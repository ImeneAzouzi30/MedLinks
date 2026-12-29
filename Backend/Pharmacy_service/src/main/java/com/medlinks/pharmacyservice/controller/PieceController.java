package com.medlinks.pharmacyservice.controller;

import com.medlinks.pharmacyservice.dto.PieceResponse;
import com.medlinks.pharmacyservice.entity.TypePiece;
import com.medlinks.pharmacyservice.service.PieceService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/api/pharmacies/{pharmacieId}/pieces")
@RequiredArgsConstructor
@Tag(name = "Pièces justificatives", description = "Autorisation d'ouverture et diplôme, pour l'administrateur")
public class PieceController {
    private final PieceService service;

    @GetMapping
    @Operation(summary = "Pièces déposées par une pharmacie")
    @ApiResponse(responseCode = "200", description = "Liste, vide si aucune pièce")
    public List<PieceResponse> lister(@PathVariable Long pharmacieId) { return service.lister(pharmacieId); }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Déposer une pièce (PDF, JPEG ou PNG, 5 Mo au plus)")
    @ApiResponse(responseCode = "201", description = "Pièce déposée, elle remplace celle du même type")
    @ApiResponse(responseCode = "400", description = "Format refusé ou fichier trop lourd", content = @Content)
    @ApiResponse(responseCode = "409", description = "Pièce déjà vérifiée", content = @Content)
    public PieceResponse deposer(@PathVariable Long pharmacieId, @RequestParam TypePiece type,
                                 @RequestPart MultipartFile fichier) throws IOException {
        return service.deposer(pharmacieId, type, fichier.getOriginalFilename(), fichier.getBytes());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Ouvrir une pièce")
    public ResponseEntity<byte[]> lire(@PathVariable Long pharmacieId, @PathVariable Long id) {
        PieceService.Contenu c = service.lire(pharmacieId, id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(c.format()))
                .cacheControl(CacheControl.noStore())
                .header("X-Content-Type-Options", "nosniff")
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline().filename(c.nom(), StandardCharsets.UTF_8).build().toString())
                .body(c.octets());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Retirer une pièce non vérifiée")
    public void retirer(@PathVariable Long pharmacieId, @PathVariable Long id) { service.retirer(pharmacieId, id); }
}
