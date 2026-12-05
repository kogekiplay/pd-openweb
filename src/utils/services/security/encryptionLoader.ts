/** Delay RSA until a shared UI actually submits a credential. Webpack retries a failed chunk on the next import. */
export async function loadRsaEncrypt() {
  return (await import('./encryption')).encrypt;
}

export async function loadEncryption() {
  const encrypt = await loadRsaEncrypt();
  return (text: unknown) => {
    const encrypted = encrypt(text);
    if (!encrypted) throw new Error('RSA encryption failed');
    return encrypted;
  };
}
