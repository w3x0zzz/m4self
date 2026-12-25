package app.m4self.planner;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import java.security.KeyStore;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import org.json.JSONObject;

/** Private, device-bound encrypted records. Never logs data or silently resets a broken key. */
final class LocalVault {
    private static final String KEY = "m4self.local.aes.v1";
    private static final String DATA = "m4self-v1", RECOVERY = "m4self-before-import-v1";
    static final String WIDGET = "m4self-widget-v1", CLOUD = "m4self-cloud-key-v1";
    private static final Object LOCK=new Object();
    private static final java.util.Set<String> UNSAVED=new java.util.HashSet<>();
    private static final int MAX_CHARS = 16000000;
    private final SharedPreferences encrypted;
    LocalVault(Context context) {
        encrypted = context.getSharedPreferences("m4self_vault_v1", Context.MODE_PRIVATE);
    }
    static boolean plannerSlot(String slot) { return DATA.equals(slot) || RECOVERY.equals(slot); }
    private static boolean allowed(String slot) { return plannerSlot(slot)||WIDGET.equals(slot)||CLOUD.equals(slot); }
    private SecretKey key(boolean create) throws Exception {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        java.security.Key existing = store.getKey(KEY, null);
        if (existing instanceof SecretKey) return (SecretKey) existing;
        if (!create || encrypted.contains(DATA) || encrypted.contains(RECOVERY) || encrypted.contains(WIDGET) || encrypted.contains(CLOUD))
            throw new java.security.GeneralSecurityException("Vault key unavailable");
        KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        generator.init(new KeyGenParameterSpec.Builder(KEY, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setKeySize(256).setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setRandomizedEncryptionRequired(true).build());
        return generator.generateKey();
    }
    String read(String slot) { synchronized(LOCK){
        try {
            if (!allowed(slot)||UNSAVED.contains(slot)) throw new IllegalArgumentException();
            String packed = encrypted.getString(slot, null);
            String plain = packed == null ? null : VaultCrypto.open(key(false), slot, packed);
            return new JSONObject().put("ok", true).put("value", plain == null ? JSONObject.NULL : plain).toString();
        } catch (Exception ex) { return "{\"ok\":false}"; }
    }}
    boolean write(String slot, String plain) { synchronized(LOCK){
        if (!allowed(slot) || plain == null || plain.length() > MAX_CHARS) return false;
        try {
            String packed = VaultCrypto.seal(key(true), slot, plain);
            boolean saved=encrypted.edit().putString(slot, packed).commit();if(saved)UNSAVED.remove(slot);else UNSAVED.add(slot);return saved;
        } catch (Exception ex) { return false; }
    }}
    boolean remove(String slot) { synchronized(LOCK){
        if (!allowed(slot)) return false;
        // The primary record is never exposed to deletion by the WebView bridge.
        if (DATA.equals(slot)) return false;
        boolean removed=encrypted.edit().remove(slot).commit();if(removed)UNSAVED.remove(slot);else UNSAVED.add(slot);return removed;
    }}
}
