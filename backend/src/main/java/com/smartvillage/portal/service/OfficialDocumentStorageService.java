package com.smartvillage.portal.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.HexFormat;

@Service
public class OfficialDocumentStorageService {
    @Value("${app.document.storage-dir:/var/lib/smart-village/official-documents}")
    private String storageDirectory;

    public StoredDocument store(MultipartFile file) throws IOException {
        if (file.isEmpty()) throw new IllegalArgumentException("Government ID file is required");
        if (!isAllowedType(file.getContentType())) throw new IllegalArgumentException("Government ID must be JPG, PNG, or PDF");
        if (file.getSize() > 5 * 1024 * 1024) throw new IllegalArgumentException("Government ID must be smaller than 5 MB");

        Path directory = Path.of(storageDirectory).toAbsolutePath().normalize();
        Files.createDirectories(directory);
        String extension = switch (file.getContentType()) {
            case "image/jpeg" -> ".jpg";
            case "image/png" -> ".png";
            default -> ".pdf";
        };
        String filename = "gid-" + Long.toUnsignedString(System.nanoTime()) + "-" + new SecureRandom().nextInt(1000000) + extension;
        Path destination = directory.resolve(filename).normalize();
        if (!destination.startsWith(directory)) throw new IOException("Invalid storage path");
        Files.copy(file.getInputStream(), destination, StandardCopyOption.REPLACE_EXISTING);

        String hash;
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            hash = HexFormat.of().formatHex(digest.digest(file.getBytes()));
        } catch (Exception exception) {
            throw new IOException("Could not hash government ID", exception);
        }
        return new StoredDocument(destination.toString(), file.getOriginalFilename(), hash);
    }

    private boolean isAllowedType(String contentType) {
        return "image/jpeg".equals(contentType) || "image/png".equals(contentType) || "application/pdf".equals(contentType);
    }

    public record StoredDocument(String storagePath, String originalFileName, String sha256) {}
}
