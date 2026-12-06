package com.smartvillage.portal.config;

import com.smartvillage.portal.entity.Official;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.time.Instant;
import java.util.Date;

@Service
public class JwtService {
    @Value("${app.security.jwt-secret}")
    private String secret;

    @Value("${app.security.jwt-expiration-minutes:480}")
    private long expirationMinutes;

    public String generateToken(Official official) {
        Instant now = Instant.now();
        return Jwts.builder()
            .subject(official.getOfficialId())
            .claim("role", "ADMIN")
            .claim("name", official.getName())
            .claim("department", official.getDepartment())
            .issuedAt(Date.from(now))
            .expiration(Date.from(now.plusSeconds(expirationMinutes * 60)))
            .signWith(getKey(), Jwts.SIG.HS256)
            .compact();
    }

    private SecretKey getKey() {
        byte[] keyBytes = Decoders.BASE64.decode(secret);
        return Keys.hmacShaKeyFor(keyBytes);
    }
}
