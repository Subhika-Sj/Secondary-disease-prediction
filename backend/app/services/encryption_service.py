import os
from cryptography.fernet import Fernet
from dotenv import load_dotenv

load_dotenv()

# In a real production setup, use a proper Key Management Service (KMS)
# For this implementation, we use an environment variable
ENCRYPTION_KEY = os.getenv("ENCRYPTION_KEY")

if not ENCRYPTION_KEY:
    # Generate a key if it doesn't exist (for development/first run)
    ENCRYPTION_KEY = Fernet.generate_key().decode()
    print(f"WARNING: ENCRYPTION_KEY not set. Using generated key: {ENCRYPTION_KEY}")

cipher_suite = Fernet(ENCRYPTION_KEY.encode())

def encrypt_data(data: bytes) -> bytes:
    """Encrypts bytes data using AES-256 (via Fernet)."""
    return cipher_suite.encrypt(data)

def decrypt_data(data: bytes) -> bytes:
    """Decrypts bytes data using AES-256 (via Fernet)."""
    return cipher_suite.decrypt(data)
