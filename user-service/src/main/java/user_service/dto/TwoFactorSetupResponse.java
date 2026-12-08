
package user_service.dto;

public class TwoFactorSetupResponse {

    private String secret;
    private String qrCode;

    public TwoFactorSetupResponse(String secret, String qrCode) {
        this.secret = secret;
        this.qrCode = qrCode;
    }

    public String getSecret() {
        return secret;
    }

    public String getQrCode() {
        return qrCode;
    }
}
