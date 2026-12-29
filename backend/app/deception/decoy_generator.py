import hashlib
import secrets

def generate_decoy_token():
    return "PG-DECOY-" + secrets.token_urlsafe(32)

def hash_decoy_token(token: str):
    return hashlib.sha256(token.encode("utf-8")).hexdigest()
