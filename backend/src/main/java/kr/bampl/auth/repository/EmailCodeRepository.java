package kr.bampl.auth.repository;

import java.util.Optional;
import kr.bampl.auth.entity.EmailCode;
import kr.bampl.auth.entity.EmailCodePurpose;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface EmailCodeRepository extends JpaRepository<EmailCode, Long> {

    /** 가장 최근에 보낸 코드만 쓴다 (다시 받으면 예전 코드는 못 쓴다) */
    Optional<EmailCode> findFirstByEmailAndPurposeOrderByCreatedAtDescIdDesc(String email, EmailCodePurpose purpose);

    @Modifying
    @Query("delete from EmailCode code where code.email = :email and code.purpose = :purpose")
    void deleteAllByEmailAndPurpose(String email, EmailCodePurpose purpose);
}
