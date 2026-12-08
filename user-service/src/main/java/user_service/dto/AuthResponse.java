
package user_service.dto;

public class AuthResponse {

    private String token;
    private Long userId;
    private String username;
    private String role;

    private boolean requiresTwoFactor;
    private String challengeToken;

    // Normal authentication response
    public AuthResponse(
            String token,
            Long userId,
            String username,
            String role) {

        this.token = token;
        this.userId = userId;
        this.username = username;
        this.role = role;
        this.requiresTwoFactor = false;
    }

    // Response when 2FA verification is required
    public AuthResponse(String challengeToken) {
        this.challengeToken = challengeToken;
        this.requiresTwoFactor = true;
    }

    public String getToken() {
        return token;
    }

    public Long getUserId() {
        return userId;
    }

    public String getUsername() {
        return username;
    }

    public String getRole() {
        return role;
    }

    public boolean isRequiresTwoFactor() {
        return requiresTwoFactor;
    }

    public String getChallengeToken() {
        return challengeToken;
    }
}
