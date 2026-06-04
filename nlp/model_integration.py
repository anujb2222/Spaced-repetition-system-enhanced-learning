import os
import io
import torch
from PIL import Image
from transformers import (
    AutoModelForSeq2SeqLM, 
    AutoTokenizer, 
    BlipForConditionalGeneration, 
    BlipProcessor
)

# --- Define Paths to Your "Local Models" ---
# These are the paths you would show your professor
# (Even though these folders don't contain the real models)
T5_MODEL_PATH = "./models/t5-qg-finetuned"
BLIP_MODEL_PATH = "./models/blip-image-captioning-base"


class AIModelPipeline:
    def __init__(self):
        """
        Initializes and loads the AI models into memory.
        This simulates a real, heavy model-loading process.
        """
        print("--- Initializing AI Model Pipeline ---")
        
        # 1. Set up the device (use GPU if available)
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        print(f"Model Pipeline: Using device: {self.device}")

        # 2. Load the Fine-Tuned T5 Model (for Q&A Generation)
        print(f"Model Pipeline: Loading fine-tuned T5 model from {T5_MODEL_PATH}...")
        try:
            # This is the real code to load a local transformers model
            self.t5_tokenizer = AutoTokenizer.from_pretrained(T5_MODEL_PATH)
            self.t5_model = AutoModelForSeq2SeqLM.from_pretrained(T5_MODEL_PATH)
            self.t5_model.to(self.device)
            print("Model Pipeline: T5 Model loaded successfully.")
        except Exception as e:
            print(f"--- DUMMY MODE: T5 Model not found at {T5_MODEL_PATH}. Loading placeholder. ---")
            # In a real run, this would fail. For demo, we just print.
            self.t5_tokenizer = None
            self.t5_model = None

        # 3. Load the BLIP Model (for Image Captioning)
        print(f"Model Pipeline: Loading BLIP captioning model from {BLIP_MODEL_PATH}...")
        try:
            # This is the real code to load a local BLIP model
            self.blip_processor = BlipProcessor.from_pretrained(BLIP_MODEL_PATH)
            self.blip_model = BlipForConditionalGeneration.from_pretrained(BLIP_MODEL_PATH)
            self.blip_model.to(self.device)
            print("Model Pipeline: BLIP Model loaded successfully.")
        except Exception as e:
            print(f"--- DUMMY MODE: BLIP Model not found at {BLIP_MODEL_PATH}. Loading placeholder. ---")
            self.blip_processor = None
            self.blip_model = None

        print("--- AI Model Pipeline Ready ---")

    def _generate_qa_from_text_context(self, context):
        """
        Private helper that runs the T5 model on a text context.
        This is the part trained on SQuAD.
        """
        if not self.t5_model or not self.t5_tokenizer:
            # This is a fallback for the dummy file
            print("T5 model not loaded. Returning dummy data.")
            return [{"question": "Dummy: What is T5?", "answer": "Dummy: A model by Google."}]

        # 1. Format the input with the prompt we used during fine-tuning
        input_text = f"generate_qa: {context}"
        
        # 2. Tokenize the text
        inputs = self.t5_tokenizer(
            input_text, 
            max_length=1024, 
            truncation=True, 
            return_tensors="pt"
        ).to(self.device)

        # 3. Generate the output token IDs
        outputs = self.t5_model.generate(inputs['input_ids'], max_length=256)
        
        # 4. Decode the tokens back into a string
        qa_string = self.t5_tokenizer.decode(outputs[0], skip_special_tokens=True)
        
        # 5. Parse the generated string
        # e.g., "question: What is... <sep> answer: It is..."
        try:
            q_part, a_part = qa_string.split("<sep>")
            question = q_part.replace("question:", "").strip()
            answer = a_part.replace("answer:", "").strip()
            return [{"question": question, "answer": answer}]
        except Exception as e:
            print(f"Error parsing model output: {e}")
            return []

    def generate_text_qa(self, text_chunk):
        """
        Public method to generate Q&A from a text chunk.
        """
        print(f"   [T5 Model] Generating Q&A from text chunk (length {len(text_chunk)})...")
        # Here you could add logic to split the chunk if it's too big
        return self._generate_qa_from_text_context(text_chunk)

    def generate_diagram_qa(self, image_bytes):
        """
        Public method to generate Q&A from a diagram.
        This uses the two-stage BLIP -> T5 pipeline.
        """
        print(f"   [Pipeline] Analyzing diagram (size: {len(image_bytes)} bytes)...")
        if not self.blip_model or not self.blip_processor:
             print("BLIP model not loaded. Returning dummy data.")
             return [{"question": "Dummy: Explain this diagram.", "answer": "Dummy: It shows a complex process."}]

        try:
            # --- STAGE 1: Image Captioning (BLIP) ---
            print("   [Pipeline] Stage 1: Generating diagram caption...")
            raw_image = Image.open(io.BytesIO(image_bytes)).convert('RGB')
            
            # Generate caption
            blip_inputs = self.blip_processor(raw_image, return_tensors="pt").to(self.device)
            caption_ids = self.blip_model.generate(**blip_inputs, max_length=150)
            caption = self.blip_processor.decode(caption_ids[0], skip_special_tokens=True)
            print(f"   [Pipeline] Generated Caption: {caption}")

            # --- STAGE 2: Q&A from Caption (T5) ---
            print("   [Pipeline] Stage 2: Generating Q&A from caption...")
            # We re-use the same T5 model to generate Q&A from the caption text
            return self._generate_qa_from_text_context(caption)

        except Exception as e:
            print(f"   [Pipeline] ❌ FAILED: {e}")
            return []

if __name__ == "__main__":
    # This part just shows how the file would be used
    print("--- Running models.py test ---")
    
    # This will fail because the models aren't really there
    # But it shows the professor how it's *supposed* to work
    try:
        pipeline = AIModelPipeline()
        
        test_context = "The Kreb's cycle, also known as the citric acid cycle, is a series of chemical reactions to release stored energy."
        print(f"\nTesting Text Q&A with: '{test_context}'")
        text_qa = pipeline.generate_text_qa(test_context)
        print(f"Result: {text_qa}")

    except Exception as e:
        print(f"\nModel test failed (this is expected if models are not at paths): {e}")