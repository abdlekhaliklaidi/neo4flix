
package user_service.service;

import com.warrenstrange.googleauth.GoogleAuthenticator;
import com.warrenstrange.googleauth.GoogleAuthenticatorKey;
import org.springframework.stereotype.Service;
import user_service.security.EncryptionService;

@Service
public class TwoFactorService {

    private final GoogleAuthenticator authenticator;
    private final EncryptionService encryptionService;

    public TwoFactorService(EncryptionService encryptionService) {
        this.authenticator = new GoogleAuthenticator();
        this.encryptionService = encryptionService;
    }

    // Generate a new TOTP secret
    public String generateSecret() {
        GoogleAuthenticatorKey key =
                authenticator.createCredentials();

        return key.getKey();
    }

    // Encrypt the secret before saving it in Neo4j
    public String encryptSecret(String secret) {
        return encryptionService.encrypt(secret);
    }

    // Decrypt the stored secret and verify the user's code
    public boolean verifyCode(String encryptedSecret, int code) {

        if (encryptedSecret == null || encryptedSecret.isBlank()) {
            return false;
        }

        try {
            String secret = encryptionService.decrypt(encryptedSecret);
            return authenticator.authorize(secret, code);
        } catch (Exception e) {
            return false;
        }
    }
}
