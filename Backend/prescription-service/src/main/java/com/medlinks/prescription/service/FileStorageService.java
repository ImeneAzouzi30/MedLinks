package com.medlinks.prescription.service;

import com.medlinks.prescription.exception.FileStorageException;
import com.medlinks.prescription.exception.InvalidFileTypeException;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

@Service
public class FileStorageService {

    @Value("${app.upload.dir:./uploads}")
    private String uploadDir;

    private Path uploadPath;

    private static final List<String> ALLOWED_CONTENT_TYPES = Arrays.asList(
            "application/pdf",
            "image/jpeg",
            "image/png"
    );

    @PostConstruct
    public void init() {
        this.uploadPath = Paths.get(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.uploadPath);
        } catch (IOException e) {
            throw new FileStorageException("Impossible de créer le dossier de stockage des fichiers : " + uploadPath, e);
        }
    }

    public String storeFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Le fichier d'ordonnance est requis");
        }

        String contentType = file.getContentType();
        String originalFilename = file.getOriginalFilename() != null ? file.getOriginalFilename().toLowerCase() : "";

        boolean isAllowedType = contentType != null && ALLOWED_CONTENT_TYPES.contains(contentType);
        boolean isAllowedExt = originalFilename.endsWith(".pdf") || originalFilename.endsWith(".jpg") || originalFilename.endsWith(".jpeg") || originalFilename.endsWith(".png");

        if (!isAllowedType && !isAllowedExt) {
            throw new InvalidFileTypeException("Format de fichier non supporté. Formats acceptés : PDF, JPEG, PNG");
        }

        String extension = "";
        if (originalFilename.contains(".")) {
            extension = originalFilename.substring(originalFilename.lastIndexOf("."));
        } else if ("application/pdf".equals(contentType)) {
            extension = ".pdf";
        } else if ("image/jpeg".equals(contentType)) {
            extension = ".jpg";
        } else if ("image/png".equals(contentType)) {
            extension = ".png";
        }

        String targetFileName = UUID.randomUUID() + extension;
        Path targetLocation = this.uploadPath.resolve(targetFileName);

        try {
            Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);
            return targetLocation.toString();
        } catch (IOException e) {
            throw new FileStorageException("Échec de l'enregistrement du fichier", e);
        }
    }

    public Resource loadFileAsResource(String filePathString) {
        try {
            Path filePath = Paths.get(filePathString).toAbsolutePath().normalize();
            Resource resource = new UrlResource(filePath.toUri());
            if (resource.exists() && resource.isReadable()) {
                return resource;
            } else {
                throw new FileStorageException("Fichier introuvable ou illisible : " + filePathString);
            }
        } catch (MalformedURLException e) {
            throw new FileStorageException("Chemin de fichier invalide : " + filePathString, e);
        }
    }

    public void deleteFile(String filePathString) {
        if (filePathString == null || filePathString.isBlank()) {
            return;
        }
        try {
            Path filePath = Paths.get(filePathString).toAbsolutePath().normalize();
            Files.deleteIfExists(filePath);
        } catch (IOException e) {
            // Log and continue
            System.err.println("Avertissement: Impossible de supprimer le fichier: " + filePathString);
        }
    }
}
