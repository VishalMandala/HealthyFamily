import crypto from 'crypto';

// The algorithm to use
const ALGORITHM = 'aes-256-gcm';
// Length of initialization vector in bytes
const IV_LENGTH = 16;
// Length of authentication tag in bytes
const AUTH_TAG_LENGTH = 16;

/**
 * Gets the master key from environment variables.
 * It must be a 32-byte (64 character hex) string for AES-256.
 */
function getMasterKey(): Buffer {
  const keyHex = process.env.ENCRYPTION_MASTER_KEY;
  if (!keyHex) {
    throw new Error('ENCRYPTION_MASTER_KEY environment variable is not set. Field-level encryption cannot proceed.');
  }
  
  const key = Buffer.from(keyHex, 'hex');
  if (key.length !== 32) {
    throw new Error(`ENCRYPTION_MASTER_KEY must be exactly 32 bytes (64 hex characters). Current length: ${key.length} bytes.`);
  }
  
  return key;
}

/**
 * Encrypts a plaintext string using AES-256-GCM.
 * @param text The plaintext string to encrypt. If empty or null, returns as is.
 * @returns A string in the format "iv:authTag:encryptedData" (all hex), or the original text if falsy.
 */
export function encryptText(text: string | null | undefined): string | null | undefined {
  if (!text) return text;
  
  try {
    const key = getMasterKey();
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
    
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const authTag = cipher.getAuthTag().toString('hex');
    
    // Return formatted ciphertext: iv:authTag:encrypted
    return `${iv.toString('hex')}:${authTag}:${encrypted}`;
  } catch (error) {
    console.error('Error encrypting text:', error);
    // In production, we might want to throw to prevent saving unencrypted sensitive data.
    throw new Error('Failed to encrypt sensitive data.');
  }
}

/**
 * Decrypts a ciphertext string back to plaintext.
 * @param cipherText The ciphertext string (must be in "iv:authTag:encryptedData" format).
 * @returns The decrypted plaintext string, or the original text if it doesn't match the format (e.g. legacy unencrypted data).
 */
export function decryptText(cipherText: string | null | undefined): string | null | undefined {
  if (!cipherText) return cipherText;
  
  // If the text doesn't contain exactly two colons, it's likely not our encrypted format (maybe legacy plaintext).
  const parts = cipherText.split(':');
  if (parts.length !== 3) {
    return cipherText;
  }
  
  try {
    const [ivHex, authTagHex, encryptedHex] = parts;
    const key = getMasterKey();
    
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encryptedHex, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  } catch (error) {
    console.error('Error decrypting text (could be invalid key or corrupted data):', error);
    // If decryption fails, we return a generic message rather than crashing, 
    // or we could throw an error depending on strictness requirements.
    return '[[ Error: Data could not be decrypted ]]';
  }
}
