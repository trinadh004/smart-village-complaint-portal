package com.smartvillage.portal.repository;

import com.smartvillage.portal.entity.Complaint;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ComplaintRepository extends JpaRepository<Complaint, String> {
}
