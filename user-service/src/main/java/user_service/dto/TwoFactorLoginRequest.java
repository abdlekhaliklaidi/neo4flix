
package user_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public class TwoFactorLoginRequest {

    @NotBlank
    private String challengeToken;

    @NotNull
    @Pattern(
        regexp = "^\\d{6}$",
        message = "Code must contain exactly 6 digits"
    )
    private String code;

    public String getChallengeToken() {
        return challengeToken;
    }

    public void setChallengeToken(String challengeToken) {
        this.challengeToken = challengeToken;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }
}
