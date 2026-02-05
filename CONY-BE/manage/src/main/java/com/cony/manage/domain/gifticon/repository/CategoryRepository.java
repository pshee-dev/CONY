package com.cony.manage.domain.gifticon.repository;

import com.cony.manage.domain.gifticon.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CategoryRepository extends JpaRepository<Category, Integer> {
    Optional<Category> findByName(String name);

    List<Category> findAllByOrderByDisplayOrderAsc();
}
