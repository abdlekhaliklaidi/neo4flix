
// package user_service.Controller;

// import java.net.URLEncoder;
// import java.nio.charset.StandardCharsets;

// import org.springframework.http.ResponseEntity;
// import org.springframework.security.core.Authentication;
// import org.springframework.web.bind.annotation.*;

// import user_service.Repository.UserRepository;
// import user_service.dto.TwoFactorSetupResponse;
// import user_service.dto.TwoFactorVerifyRequest;
// import user_service.model.User;
// import user_service.service.QrCodeService;
// import user_service.service.TwoFactorService;

// @RestController
// @RequestMapping("/api/auth/2fa")
// public class TwoFactorController {

//     private final UserRepository userRepository;
//     private final TwoFactorService twoFactorService;
//     private final QrCodeService qrCodeService;

//     public TwoFactorController(
//             UserRepository userRepository,
//             TwoFactorService twoFactorService,
//             QrCodeService qrCodeService) {

//         this.userRepository = userRepository;
//         this.twoFactorService = twoFactorService;
//         this.qrCodeService = qrCodeService;
//     }

//     @PostMapping("/setup")
//     public ResponseEntity<?> setup(Authentication authentication) {

//         // User user = userRepository
//         //         .findByUsername(authentication.getName())
//         //         .orElseThrow(() ->
//         //                 new IllegalArgumentException("User not found"));

//         User authenticatedUser = (User) authentication.getPrincipal();

//         User user = userRepository
//         .findByUsername(authenticatedUser.getUsername())
//         .orElseThrow(() -> new IllegalArgumentException("User not found"));

//         if (user.isTwoFactorEnabled()) {
//             return ResponseEntity.badRequest()
//                     .body("Two-factor authentication is already enabled");
//         }

//         String secret = twoFactorService.generateSecret();

//         String encryptedSecret =
//                 twoFactorService.encryptSecret(secret);

//         user.setTwoFactorSecret(encryptedSecret);
//         userRepository.save(user);

//         String label = URLEncoder.encode(
//                 "Neo4Flix:" + user.getUsername(),
//                 StandardCharsets.UTF_8
//         );

//         String issuer = URLEncoder.encode(
//                 "Neo4Flix",
//                 StandardCharsets.UTF_8
//         );

//         String otpUri =
//                 "otpauth://totp/" + label
//                 + "?secret=" + secret
//                 + "&issuer=" + issuer
//                 + "&algorithm=SHA1&digits=6&period=30";

//         String qrCode = qrCodeService.generateQrCode(otpUri);

//         return ResponseEntity.ok(
//                 new TwoFactorSetupResponse(secret, qrCode)
//         );
//     }

//     @PostMapping("/enable")
//     public ResponseEntity<?> enable(
//             Authentication authentication,
//             @RequestBody TwoFactorVerifyRequest request) {

//         // User user = userRepository
//         //         .findByUsername(authentication.getName())
//         //         .orElseThrow(() ->
//         //                 new IllegalArgumentException("User not found"));

//         User authenticatedUser = (User) authentication.getPrincipal();

//         User user = userRepository
//         .findByUsername(authenticatedUser.getUsername())
//         .orElseThrow(() -> new IllegalArgumentException("User not found"));

//         if (user.isTwoFactorEnabled()) {
//             return ResponseEntity.badRequest()
//                     .body("Two-factor authentication is already enabled");
//         }

//         if (user.getTwoFactorSecret() == null) {
//             return ResponseEntity.badRequest()
//                     .body("Please complete 2FA setup first");
//         }

//         boolean valid = twoFactorService.verifyCode(
//                 user.getTwoFactorSecret(),
//                 request.getCode()
//         );

//         if (!valid) {
//             return ResponseEntity.badRequest()
//                     .body("Invalid verification code");
//         }

//         user.setTwoFactorEnabled(true);
//         userRepository.save(user);

//         return ResponseEntity.ok(
//                 "Two-factor authentication enabled successfully"
//         );
//     }
// }
