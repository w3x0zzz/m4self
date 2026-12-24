package app.m4self.planner;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
public final class VaultCryptoTest {
    private static void mustFail(SecretKey key,String slot,String record) throws Exception {
        try { VaultCrypto.open(key,slot,record); }
        catch (java.security.GeneralSecurityException expected) { return; }
        throw new AssertionError("tampered record accepted");
    }
    public static void main(String[] args) throws Exception {
        KeyGenerator g=KeyGenerator.getInstance("AES");g.init(256);SecretKey key=g.generateKey();
        String source="synthetic test data / Unicode: тест";
        String a=VaultCrypto.seal(key,"m4self-v1",source);
        String b=VaultCrypto.seal(key,"m4self-v1",source);
        if (a.equals(b)||a.contains(source)||!VaultCrypto.open(key,"m4self-v1",a).equals(source))throw new AssertionError("AES-GCM round-trip");
        mustFail(key,"m4self-before-import-v1",a);
        mustFail(g.generateKey(),"m4self-v1",a);
        int i=a.lastIndexOf(':')+2;char c=a.charAt(i);
        mustFail(key,"m4self-v1",a.substring(0,i)+(c=='A'?'B':'A')+a.substring(i+1));
        System.out.println("PASS: authenticated encryption, random nonce, tamper detection and slot binding");
    }
}
