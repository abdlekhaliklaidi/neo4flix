package user_service.service;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import user_service.Repository.UserRepository;
import user_service.dto.AuthResponse;
import user_service.dto.LoginRequest;
import user_service.dto.RegisterRequest;
import user_service.model.User;
import user_service.security.JwtService;
import user_service.service.TwoFactorService;
import user_service.dto.TwoFactorSetupResponse;
import user_service.service.QrCodeService;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final TwoFactorService twoFactorService;
    private final QrCodeService qrCodeService;

    public AuthService(
        UserRepository userRepository,
        PasswordEncoder passwordEncoder,
        JwtService jwtService,
        TwoFactorService twoFactorService,
        QrCodeService qrCodeService) {

    this.userRepository = userRepository;
    this.passwordEncoder = passwordEncoder;
    this.jwtService = jwtService;
    this.twoFactorService = twoFactorService;
    this.qrCodeService = qrCodeService;
}

    public AuthResponse register(RegisterRequest request) {

        if (request.getUsername() == null || request.getUsername().isBlank()) {

            throw new IllegalArgumentException(
                    "Username is required"
            );
        }

        if (request.getEmail() == null || request.getEmail().isBlank()) {

            throw new IllegalArgumentException(
                    "Email is required"
            );
        }

        if (request.getPassword() == null || request.getPassword().isBlank()) {

            throw new IllegalArgumentException(
                    "Password is required"
            );
        }

        if (userRepository.existsByUsername(
                request.getUsername())) {

            throw new IllegalArgumentException(
                    "Username already exists"
            );
        }

        if (userRepository.existsByEmail(
                request.getEmail())) {

            throw new IllegalArgumentException(
                    "Email already exists"
            );
        }

        User user = new User();

        user.setUsername(request.getUsername());
        user.setEmail(request.getEmail());


        // Password is hashed
        user.setPassword(
                passwordEncoder.encode(
                        request.getPassword()
                )
        );

        user.setRole("USER");

        Long nextId = userRepository.findMaxUserId() + 1;

        System.out.println("MAX USER ID = " + nextId);

        user.setId(nextId);

        User savedUser = userRepository.save(user);

        System.out.println("SAVED USER = " + savedUser.getUsername() + " / ID = " + savedUser.getId());


        String token = jwtService.generateToken(savedUser);

        return new AuthResponse(
                token,
                savedUser.getId(),
                savedUser.getUsername(),
                savedUser.getRole()
        );
    }

    
public AuthResponse login(LoginRequest request) {

    User user = userRepository.findByUsername(request.getUsername())
            .orElseThrow(() ->
                    new IllegalArgumentException(
                            "Invalid username or password"
                    )
            );

    if (!passwordEncoder.matches(
            request.getPassword(),
            user.getPassword())) {

        throw new IllegalArgumentException(
                "Invalid username or password"
        );
    }

    // If 2FA is enabled, do not issue an access token yet
    if (user.isTwoFactorEnabled()) {

        if (user.getTwoFactorSecret() == null
                || user.getTwoFactorSecret().isBlank()) {

            throw new IllegalStateException(
                    "Two-factor authentication is not configured correctly"
            );
        }

        String challengeToken =
                jwtService.generateTwoFactorChallengeToken(user);

        return new AuthResponse(challengeToken);
    }

    // Normal login when 2FA is disabled
    String token = jwtService.generateToken(user);

    return new AuthResponse(
            token,
            user.getId(),
            user.getUsername(),
            user.getRole()
    );
}

    public AuthResponse verifyTwoFactorLogin(
        String challengeToken,
        int code) {

    if (!jwtService.isTwoFactorChallengeTokenValid(challengeToken)) {
        throw new IllegalArgumentException(
                "Invalid or expired 2FA challenge"
        );
    }

    String username = jwtService.extractUsername(challengeToken);

    User user = userRepository.findByUsername(username)
            .orElseThrow(() ->
                    new IllegalArgumentException("User not found")
            );

    if (!user.isTwoFactorEnabled()) {
        throw new IllegalArgumentException(
                "Two-factor authentication is not enabled"
        );
    }

    boolean valid = twoFactorService.verifyCode(
            user.getTwoFactorSecret(),
            code
    );

    if (!valid) {
        throw new IllegalArgumentException(
                "Invalid verification code"
        );
    }

    // Only now do we issue the final access token
    String accessToken = jwtService.generateToken(user);

    return new AuthResponse(
            accessToken,
            user.getId(),
            user.getUsername(),
            user.getRole()
    );
}


    public void enableTwoFactor(String username, int code) {

    User user = userRepository.findByUsername(username)
            .orElseThrow(() ->
                    new IllegalArgumentException("User not found"));

    if (user.isTwoFactorEnabled()) {
        throw new IllegalStateException(
                "Two-factor authentication is already enabled");
    }

    String encryptedSecret = user.getTwoFactorSecret();

    if (encryptedSecret == null || encryptedSecret.isBlank()) {
        throw new IllegalStateException(
                "Please configure 2FA first");
    }

    boolean valid = twoFactorService.verifyCode(
            encryptedSecret,
            code
    );

    if (!valid) {
        throw new IllegalArgumentException(
                "Invalid verification code");
    }

    user.setTwoFactorEnabled(true);

    userRepository.save(user);
}

public TwoFactorSetupResponse setupTwoFactor(String username) {

    User user = userRepository.findByUsername(username)
            .orElseThrow(() ->
                    new IllegalArgumentException("User not found"));

    if (user.isTwoFactorEnabled()) {
        throw new IllegalStateException(
                "Two-factor authentication is already enabled");
    }

    String encryptedSecret = user.getTwoFactorSecret();
    String secret;

    if (encryptedSecret != null && !encryptedSecret.isBlank()) {

        // Reuse the existing pending secret
        secret = twoFactorService.decryptSecret(encryptedSecret);

    } else {

        // Generate and encrypt a new secret
        secret = twoFactorService.generateSecret();

        encryptedSecret = twoFactorService.encryptSecret(secret);

        user.setTwoFactorSecret(encryptedSecret);

        userRepository.save(user);
    }

    String otpAuthUrl = twoFactorService.generateOtpAuthUrl(
            user.getUsername(),
            secret
    );

    String qrCode = qrCodeService.generateQrCode(otpAuthUrl);

    return new TwoFactorSetupResponse(secret, qrCode);
}
}
