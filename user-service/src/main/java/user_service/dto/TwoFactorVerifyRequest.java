
package user_service.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public class TwoFactorVerifyRequest {

    @NotNull
    @Pattern(regexp = "^\\d{6}$", message = "Code must contain exactly 6 digits")
    private String code;

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }
}
