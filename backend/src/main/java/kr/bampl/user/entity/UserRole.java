package kr.bampl.user.entity;

/** 회원 권한. 사장님 · 매니저는 회원이 아니라 매장에 붙는 권한이라 여기 없다. */
public enum UserRole {
    USER,
    ADMIN
}
