package user_service.Repository;

import user_service.model.User;
import org.springframework.data.neo4j.repository.Neo4jRepository;
import org.springframework.data.neo4j.repository.query.Query;

import java.util.Optional;

public interface UserRepository
        extends Neo4jRepository<User, Long> {

    Optional<User> findByUsername(String username);

    Optional<User> findByEmail(String email);

    boolean existsByUsername(String username);

    boolean existsByEmail(String email);

    @Query("""
        MATCH (u:User)
        WHERE u.id IS NOT NULL
        RETURN coalesce(max(u.id), 0)
        """)
    Long findMaxUserId();

    @Query("""
    MATCH (u:User {id: $id})
    SET u.twoFactorSecret = $secret
    RETURN u
    """)
    Optional<User> updateTwoFactorSecret(Long id, String secret);
}
