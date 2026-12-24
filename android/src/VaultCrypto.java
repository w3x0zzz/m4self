package app.m4self.planner;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.util.Base64;
import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** Versioned authenticated encryption; the Android caller owns the key lifecycle. */
final class VaultCrypto {
    private static final String PREFIX = "v1:";
    static String seal(SecretKey key, String slot, String plaintext) throws GeneralSecurityException {
        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE, key);
        cipher.updateAAD(slot.getBytes(StandardCharsets.UTF_8));
        byte[] iv = cipher.getIV();
        if (iv == null || iv.length != 12) throw new GeneralSecurityException("Invalid nonce");
        byte[] ciphertext = cipher.doFinal(plaintext.getBytes(StandardCharsets.UTF_8));
        return PREFIX + Base64.getEncoder().encodeToString(iv) + ":" + Base64.getEncoder().encodeToString(ciphertext);
    }
    static String open(SecretKey key, String slot, String packed) throws GeneralSecurityException {
        if (packed == null || !packed.startsWith(PREFIX)) throw new GeneralSecurityException("Unknown vault format");
        String[] parts = packed.split(":", -1);
        if (parts.length != 3) throw new GeneralSecurityException("Invalid vault record");
        try {
            byte[] iv = Base64.getDecoder().decode(parts[1]);
            byte[] ciphertext = Base64.getDecoder().decode(parts[2]);
            if (iv.length != 12 || ciphertext.length < 16) throw new GeneralSecurityException("Invalid vault record");
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, iv));
            cipher.updateAAD(slot.getBytes(StandardCharsets.UTF_8));
            return new String(cipher.doFinal(ciphertext), StandardCharsets.UTF_8);
        } catch (IllegalArgumentException ex) { throw new GeneralSecurityException("Invalid vault record", ex); }
    }
}
