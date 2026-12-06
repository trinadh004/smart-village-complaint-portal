package com.smartvillage.portal.repository;

import com.smartvillage.portal.entity.Official;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface OfficialRepository extends JpaRepository<Official, String> {
    Optional<Official> findByOfficialId(String officialId);
    Optional<Official> findByMobile(String mobile);
    boolean existsByOfficialId(String officialId);
    boolean existsByMobile(String mobile);
}
