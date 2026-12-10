package user_service.Controller;

import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import user_service.dto.LoginRequest;
import user_service.dto.RegisterRequest;
import user_service.service.AuthService;
import user_service.Repository.UserRepository;

import java.security.Principal;
import user_service.dto.TwoFactorVerifyRequest;
import user_service.dto.TwoFactorLoginRequest;

import org.springframework.security.core.Authentication;
import user_service.model.User;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final UserRepository userRepository;

    public AuthController(
            AuthService authService,
            UserRepository userRepository) {

        this.authService = authService;
        this.userRepository = userRepository;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(
            @Valid @RequestBody RegisterRequest request) {

        try {

            // Check email uniqueness
            if (userRepository.existsByEmail(request.getEmail())) {

                throw new IllegalArgumentException(
                        "Email is already registered"
                );
            }
            
            // Check username uniqueness
            if (userRepository.existsByUsername(request.getUsername())) {

                throw new IllegalArgumentException(
                        "Username is already registered"
                );
            }


            return ResponseEntity.ok(
                    authService.register(request)
            );

        } catch (IllegalArgumentException e) {

            return ResponseEntity
                    .badRequest()
                    .body(e.getMessage());
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(
            @RequestBody LoginRequest request) {

        try {

            return ResponseEntity.ok(
                    authService.login(request)
            );

        } catch (IllegalArgumentException e) {

            return ResponseEntity
                    .status(401)
                    .body(e.getMessage());
        }
    }

    private String getAuthenticatedUsername(Principal principal) {

    if (principal instanceof Authentication authentication) {

        Object authenticatedUser = authentication.getPrincipal();

        if (authenticatedUser instanceof User user) {
            return user.getUsername();
        }

        return authentication.getName();
    }

    return principal.getName();
}
    
    @PostMapping("/2fa/setup")
public ResponseEntity<?> setupTwoFactor(Principal principal) {

    try {
        return ResponseEntity.ok(
                authService.setupTwoFactor(getAuthenticatedUsername(principal))
        );

    } catch (IllegalArgumentException e) {
        return ResponseEntity.badRequest().body(e.getMessage());

    } catch (IllegalStateException e) {
        return ResponseEntity.badRequest().body(e.getMessage());
    }
}

    @PostMapping("/2fa/enable")
    public ResponseEntity<?> enableTwoFactor(
        @Valid @RequestBody TwoFactorVerifyRequest request,
        Principal principal) {

    try {
        authService.enableTwoFactor(
                getAuthenticatedUsername(principal),
                // request.getCode()
                Integer.parseInt(request.getCode())
        );

        return ResponseEntity.ok(
                "Two-factor authentication enabled successfully"
        );

    } catch (IllegalArgumentException e) {
        return ResponseEntity.badRequest().body(e.getMessage());

    } catch (IllegalStateException e) {
        return ResponseEntity.badRequest().body(e.getMessage());
    }
}


@PostMapping("/2fa/verify")
public ResponseEntity<?> verifyTwoFactorLogin(
        @Valid @RequestBody TwoFactorLoginRequest request) {

    try {
        return ResponseEntity.ok(
                authService.verifyTwoFactorLogin(
                        request.getChallengeToken(),
                        // request.getCode()
                        Integer.parseInt(request.getCode())
                )
        );

    } catch (IllegalArgumentException e) {
        return ResponseEntity
                .status(401)
                .body(e.getMessage());

    } catch (IllegalStateException e) {
        return ResponseEntity
                .status(401)
                .body(e.getMessage());
    }
}

}
