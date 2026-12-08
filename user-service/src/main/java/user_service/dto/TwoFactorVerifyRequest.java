
package user_service.dto;

public class TwoFactorVerifyRequest {

    private int code;

    public TwoFactorVerifyRequest() {
    }

    public int getCode() {
        return code;
    }

    public void setCode(int code) {
        this.code = code;
    }
}
