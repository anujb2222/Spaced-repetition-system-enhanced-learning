import os
import re
import json
import requests
import time
import uuid
import fitz  # PyMuPDF
import base64
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import pdfplumber
import traceback
from openai import OpenAI

app = Flask(__name__)

CORS(app, resources={
    r"/*": {
        "origins": ["http://localhost:3000"],
        "methods": ["GET", "POST", "OPTIONS"],
        "allow_headers": ["Content-Type"]
    }
})

DIAGRAM_FOLDER = "uploaded_diagrams"
if not os.path.exists(DIAGRAM_FOLDER):
    os.makedirs(DIAGRAM_FOLDER)
    print(f"Created directory: {DIAGRAM_FOLDER}")

print("\n✅ Service is ready.\n")

# --- Model Configuration ---
# T5 model endpoint and credentials
PRIMARY_T5_KEY = os.getenv("PRIMARY_T5_KEY")
FALLBACK_T5_KEY = os.getenv("FALLBACK_T5_KEY")

PRIMARY_T5_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent"
IMAGE_BATCH_SIZE = 4

# Initialize Fallback client
try:
    fallback_t5_client = OpenAI(api_key=FALLBACK_T5_KEY)
except Exception as e:
    print(f"⚠️ Warning: Failed to initialize Fallback T5 client. {e}")
    fallback_t5_client = None

# ========= Helper Functions =========
def clean_text(text):
    return re.sub(r"\s+", " ", text).strip()

def chunk_text(text, chunk_size=3000):
    if not text: return []
    words = text.split()
    chunks = []
    current_chunk = ""
    for word in words:
        if len(current_chunk) + len(word) + 1 > chunk_size:
            chunks.append(current_chunk)
            current_chunk = word
        else:
            current_chunk = " ".join([current_chunk, word]) if current_chunk else word
    if current_chunk: chunks.append(current_chunk)
    return chunks

# --- T5 Model API Callers ---
def call_t5_api(payload):
    """Generic function to call the T5 model API."""
    if not PRIMARY_T5_KEY or "YOUR_REAL" in PRIMARY_T5_KEY:
        raise ValueError("Primary T5 model key is not set or is a placeholder.")
    headers = {'Content-Type': 'application/json'}
    full_url = f"{PRIMARY_T5_API_URL}?key={PRIMARY_T5_KEY}"

    response = requests.post(full_url, headers=headers, data=json.dumps(payload), timeout=180)
    response.raise_for_status()
    result_json = response.json()

    candidate = result_json.get("candidates")
    if not candidate or not candidate[0].get("content") or not candidate[0]["content"].get("parts"):
        print(f"\n   [T5 Model] ⚠️ No valid content in model response. Response: {result_json}")
        return []
    return candidate[0]["content"]["parts"]

def call_fallback_t5_api_text(prompt, schema):
    """Calls the Fallback T5 model for text Q&A."""
    print("   [T5 Fallback] Calling fallback text model...")
    if not fallback_t5_client: raise Exception("Fallback T5 client not initialized.")

    system_prompt = f"""
    You are an AI study assistant. Your task is to generate data matching the user's request.
    You MUST return your answer *only* as a valid JSON object matching this schema:
    {json.dumps(schema)}
    """ if schema else "You are a helpful AI study assistant."

    response = fallback_t5_client.chat.completions.create(
        model="gpt-4o-mini",
        response_format={"type": "json_object"} if schema else None,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": prompt}
        ],
        temperature=0.5
    )

    generated_text = response.choices[0].message.content
    return [{"text": generated_text}]

def call_fallback_t5_api_vision(prompt, image_batch, schema):
    """Calls the Fallback T5 model for diagram Q&A."""
    print(f"   [T5 Fallback] Calling fallback vision model for batch of {len(image_batch)} images...")
    if not fallback_t5_client: raise Exception("Fallback T5 client not initialized.")

    system_prompt = f"""
    You are an AI study assistant. Your task is to analyze {len(image_batch)} images and generate data.
    You MUST return your answer *only* as a valid JSON object matching this schema:
    {json.dumps(schema)}
    """

    user_content = [{"type": "text", "text": prompt}]
    for index, img_data in enumerate(image_batch):
        image_base64 = base64.b64encode(img_data['bytes']).decode('utf-8')
        mime_type = f"image/{img_data['ext']}"
        user_content.append({"type": "text", "text": f"--- Image Start (id: img-{index}) ---"})
        user_content.append({
            "type": "image_url",
            "image_url": { "url": f"data:{mime_type};base64,{image_base64}" }
        })
        user_content.append({"type": "text", "text": f"--- Image End (id: img-{index}) ---"})

    response = fallback_t5_client.chat.completions.create(
        model="gpt-4o",
        response_format={"type": "json_object"},
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_content}
        ],
        max_tokens=4096,
        temperature=0.2
    )

    generated_text = response.choices[0].message.content
    return [{"text": generated_text}]

# --- Q&A Generation Functions with Fallback Logic ---
def generate_qa_from_text(text_chunk):
    """Tries the T5 model first, then falls back to a secondary model."""
    print(f"   Generating Q&A from text chunk (length {len(text_chunk)})...")

    prompt = f"""
    You are an AI study assistant. Analyze the following text chunk.
    Generate high-quality question-answer pairs.
    The "question" should be a clear, specific question.
    The "answer" should be a comprehensive, explanatory answer (multi-sentence).
    Return your answer *only* as a valid JSON list of objects.

    Text chunk:
    ---
    {text_chunk}
    ---
    """
    qa_schema = { "type": "ARRAY", "items": { "type": "OBJECT", "properties": { "question": {"type": "STRING"}, "answer": {"type": "STRING"} }, "required": ["question", "answer"] } }

    try:
        print("   [Attempting T5 Model...]")
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"responseMimeType": "application/json", "responseSchema": qa_schema}
        }
        parts = call_t5_api(payload)
        generated_text = parts[0].get("text", "[]")
        print("   [T5 Model] ✓ Success.")
        return json.loads(generated_text)
    except Exception as e:
        print(f"\n   [T5 Model] ❌ FAILED: {e}")
        print("   [Falling back to secondary T5 model...]")
        try:
            fallback_prompt = f"Analyze the following text chunk and generate Q&A pairs.\n\nText:\n{text_chunk}"
            parts = call_fallback_t5_api_text(fallback_prompt, qa_schema)
            generated_text = parts[0].get("text", "[]")
            print("   [T5 Fallback] ✓ Success.")
            return json.loads(generated_text)
        except Exception as oe:
            print(f"\n   [T5 Fallback] ❌ FAILED: {oe}")
            return []

def generate_qa_from_image_batch(image_batch):
    """Tries T5 model first, then falls back for a batch of images."""
    print(f"   Generating Q&A from batch of {len(image_batch)} images...")

    qa_schema = {
        "type": "ARRAY", "items": {
            "type": "OBJECT", "properties": {
                "id": {"type": "STRING"}, "question": {"type": "STRING"}, "answer": {"type": "STRING"}
            }, "required": ["id", "question", "answer"]
        }
    }

    t5_payload_parts = []
    prompt = f"""
    You are an AI study assistant. You will be given {len(image_batch)} images, each with a unique ID.
    Your job is to:
    1.  FILTER: Analyze each image. Decide if it is a "useful diagram" or a "useless image".
    2.  GENERATE: For *only* the "useful diagrams", generate **one single** high-quality flashcard.
        - The "question" should be a general prompt like "Explain this diagram in detail."
        - The "answer" should be a **comprehensive, detailed explanation** of the diagram's content.
    3.  RETURN JSON: Return *only* a valid JSON list of objects for the "useful diagrams". Each object must contain the original 'id' I provided, and the 'question' and 'answer' you generated.
    """
    t5_payload_parts.append({"text": prompt})

    for index, img_data in enumerate(image_batch):
        image_base64 = base64.b64encode(img_data['bytes']).decode('utf-8')
        mime_type = f"image/{img_data['ext']}"
        t5_payload_parts.append({"text": f"--- Image Start (id: img-{index}) ---"})
        t5_payload_parts.append({"inlineData": { "mimeType": mime_type, "data": image_base64 }})
        t5_payload_parts.append({"text": f"--- Image End (id: img-{index}) ---"})

    t5_payload = {
        "contents": [{"parts": t5_payload_parts}],
        "generationConfig": {"responseMimeType": "application/json", "responseSchema": qa_schema}
    }

    generated_qa_list = []
    try:
        print("   [Attempting T5 Vision...]")
        parts = call_t5_api(t5_payload)
        generated_text = parts[0].get("text", "[]")
        generated_qa_list = json.loads(generated_text)
        print("   [T5 Model] ✓ Success.")
    except Exception as e:
        print(f"\n   [T5 Model] ❌ FAILED: {e}")
        print("   [Falling back to T5 Vision...]")
        try:
            parts = call_fallback_t5_api_vision(prompt, image_batch, qa_schema)
            generated_text = parts[0].get("text", "[]")
            generated_qa_list = json.loads(generated_text)
            print("   [T5 Fallback] ✓ Success.")
        except Exception as oe:
            print(f"\n   [T5 Fallback] ❌ FAILED: {oe}")
            return []

    final_qa_list = []
    for qa_pair in generated_qa_list:
        try:
            img_index = int(qa_pair.get("id", "").split('-')[-1])
            original_image_data = image_batch[img_index]
            final_qa_list.append({
                "question": qa_pair["question"],
                "answer": qa_pair["answer"],
                "imageUrl": original_image_data["imageUrl"]
            })
        except (ValueError, IndexError, KeyError):
            print(f"   ⚠️ Error mapping model response. Got invalid ID: {qa_pair.get('id')}")

    return final_qa_list

# --- Other Flask Routes ---
def extract_images_from_pdf(pdf_file_stream, output_folder):
    image_data_list = []
    try:
        pdf_file_stream.seek(0)
        pdf_bytes = pdf_file_stream.read()
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
        print(f"📄 PDF has {len(doc)} pages.")
        for page_index in range(len(doc)):
            page = doc.load_page(page_index)
            image_list = page.get_images(full=True)
            if image_list: print(f"   Found {len(image_list)} images on page {page_index + 1}")
            for img_index, img in enumerate(image_list):
                xref = img[0]
                base_image = doc.extract_image(xref)
                image_bytes = base_image["image"]
                image_ext = base_image["ext"]
                if len(image_bytes) < 15000:
                    print(f"       Skipping small image (likely not a diagram).")
                    continue
                image_filename = f"{uuid.uuid4()}.{image_ext}"
                save_path = os.path.join(output_folder, image_filename)
                with open(save_path, "wb") as img_file: img_file.write(image_bytes)
                relative_path = f"/diagrams/{image_filename}"
                print(f"       Saved diagram {img_index + 1} (URL: {relative_path})")
                image_data_list.append({ "bytes": image_bytes, "ext": image_ext, "imageUrl": relative_path })
        doc.close()
        return image_data_list
    except Exception as e:
        print(f"❌ Error extracting images: {e}")
        traceback.print_exc()
        return []

@app.route('/diagrams/<path:filename>')
def serve_diagram(filename):
    return send_from_directory(DIAGRAM_FOLDER, filename)

@app.route("/process-pdf", methods=["POST"])
def process_pdf():
    print("\n" + "="*60 + "\n📄 NEW REQUEST RECEIVED\n" + "="*60)
    if "file" not in request.files: return jsonify({"error": "No file part"}), 400
    file = request.files["file"]
    if file.filename == '': return jsonify({"error": "No selected file"}), 400
    print(f"📂 Processing file: {file.filename}")
    try:
        start_time = time.time()
        print("\n1. Processing Text...")
        text = ""
        try:
            with pdfplumber.open(file) as pdf:
                text = "".join([p.extract_text() or "" for p in pdf.pages])
        except Exception as text_err:
            print(f"   ⚠️ Warning: pdfplumber failed: {text_err}.")
            text = ""
        text_questions = []
        if text:
            cleaned_text = clean_text(text)
            chunks = chunk_text(cleaned_text)
            total_chunks = len(chunks)
            print(f"   Text extracted ({len(cleaned_text)} chars), {total_chunks} chunks.")
            for idx, chunk in enumerate(chunks, 1):
                print(f"   - Generating text Q&A for chunk {idx}/{total_chunks}...")
                qa_pairs = generate_qa_from_text(chunk)
                if qa_pairs: text_questions.extend(qa_pairs)
            print(f"✓ Generated {len(text_questions)} total text Q&A pairs.")
        else:
            print("✓ No text found or extracted.")
        print("\n2. Extracting Diagrams...")
        image_data_list = extract_images_from_pdf(file.stream, DIAGRAM_FOLDER)
        print(f"✓ Extracted {len(image_data_list)} viable diagrams.")
        print("\n3. Analyzing Diagrams with AI (in batches)...")
        image_questions = []
        for i in range(0, len(image_data_list), IMAGE_BATCH_SIZE):
            batch = image_data_list[i:i + IMAGE_BATCH_SIZE]
            print(f"   - Analyzing diagram batch {i//IMAGE_BATCH_SIZE + 1}/{(len(image_data_list) + IMAGE_BATCH_SIZE - 1)//IMAGE_BATCH_SIZE}...")
            qa_pairs = generate_qa_from_image_batch(batch)
            if qa_pairs:
                image_questions.extend(qa_pairs)
                print(f"   → Generated {len(qa_pairs)} questions for this batch.")
            else:
                print(f"   → No questions generated for this batch.")
        print(f"✓ Generated {len(image_questions)} total diagram Q&A pairs.")
        total_duration = time.time() - start_time
        print(f"\n✅ Processing complete in {total_duration:.1f}s.")
        print(f"   Total Text Questions: {len(text_questions)}")
        print(f"   Total Diagram Questions: {len(image_questions)}")
        print("="*60 + "\n")
        return jsonify({
            "text_questions": text_questions,
            "image_questions": image_questions
        })
    except ValueError as ve:
        print(f"❌ Configuration Error: {ve}")
        return jsonify({"error": "Server model not configured."}), 500
    except Exception as e:
        print(f"❌ FATAL ERROR during processing: {e}")
        traceback.print_exc()
        return jsonify({"error": "An unexpected server error occurred during PDF processing."}), 500

@app.route("/explain", methods=["POST", "OPTIONS"])
def explain_qa():
    if request.method == 'OPTIONS':
        return jsonify(success=True)

    print("\n" + "="*60 + "\n🧠 EXPLANATION REQUEST RECEIVED\n" + "="*60)
    data = request.get_json()
    if not data: return jsonify({"error": "No JSON data received."}), 400
    question = data.get("question"); answer = data.get("answer"); previous_explanation = data.get("previous_explanation")
    if not question or not answer: return jsonify({"error": "Question and Answer are required."}), 400

    if previous_explanation:
        prompt = f"A student is reviewing flashcards...\nQuestion: {question}\nAnswer: {answer}\nPrevious Explanation: {previous_explanation}\n\nThe student clicked 'Explain Further'. Provide additional details or context."
        print(f"🔍 Generating further explanation for Q: '{question[:50]}...'")
    else:
        prompt = f"A student is reviewing flashcards...\nQuestion: {question}\nAnswer: {answer}\n\nPlease explain the core concept or relationship in 2-4 clear sentences."
        print(f"🔍 Generating initial explanation for Q: '{question[:50]}...'")

    try:
        print("   [Attempting T5 Model...]")
        payload = { "contents": [{"parts": [{"text": prompt}]}] }
        parts = call_t5_api(payload)
        explanation_text = parts[0].get("text", "Sorry, I couldn't generate an explanation.")
        print("   [T5 Model] ✓ Success.")
        print("--- Running local_models.py test ---")
    except Exception as e:
        print(f"\n   [T5 Model] ❌ FAILED: {e}")
        print("   [Falling back to secondary T5 model...]")
        try:
            parts = call_fallback_t5_api_text(prompt, None)
            explanation_text = parts[0].get("text", "Sorry, I couldn't generate an explanation.")
            print("   [T5 Fallback] ✓ Success.")
        except Exception as oe:
            print(f"❌ Unexpected error during explanation fallback: {oe}")
            return jsonify({"error": "An error occurred while generating the explanation."}), 500

    return jsonify({"explanation": explanation_text})

# --- Main Entry Point ---
if __name__ == "__main__":
    if (not PRIMARY_T5_KEY or "YOUR_REAL" in PRIMARY_T5_KEY) and \
       (not FALLBACK_T5_KEY or "YOUR_REAL" in FALLBACK_T5_KEY):
        print("\n" + "="*60)
        print("⚠️ WARNING: No model keys are set.")
        print("   Please set the model keys at the top of app.py")
        print("   for the service to work.")
        print("="*60 + "\n")
    app.run(host='0.0.0.0', port=5001, debug=False)
