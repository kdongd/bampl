package kr.bampl.partner;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.time.Clock;
import java.util.*;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.*;

@Configuration
@EnableScheduling
class PartnerWeb implements WebMvcConfigurer {
    private final PartnerAdmin admin;
    private final PartnerReceipts receipts;
    private final JdbcTemplate db;
    private final Clock clock;
    private final Map<String,Window> clients=new HashMap<>();
    private final String salt=kr.bampl.global.security.Hashes.randomToken();
    @Scheduled(fixedRate=60000)
    synchronized void discardOldCounters(){
        long now=clock.millis();
        clients.entrySet().removeIf(e->e.getValue().start()+60000<=now);
    }
    private record Window(long start,int count){}
    PartnerWeb(PartnerAdmin admin,PartnerReceipts receipts,JdbcTemplate db,Clock clock){
        this.admin=admin; this.receipts=receipts;this.db=db;this.clock=clock;
    }
    @Override public void addResourceHandlers(ResourceHandlerRegistry handlers){
        handlers.addResourceHandler("/partner/assets/**").addResourceLocations("classpath:/partner/public/");
    }
    @Override public void addInterceptors(InterceptorRegistry interceptors){
        interceptors.addInterceptor(new HandlerInterceptor(){
            @Override public boolean preHandle(HttpServletRequest request,HttpServletResponse response,Object handler){
                response.setHeader("Cache-Control","no-store");
                response.setHeader("Referrer-Policy","no-referrer");
                response.setHeader("Content-Security-Policy","default-src 'self'; img-src 'self' blob:; style-src 'self'; script-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'");
                if(request.getMethod().equals("POST") && request.getRequestURI().startsWith("/api/partner/") && !accept(request.getRemoteAddr())){
                    response.setStatus(429);response.setHeader("Retry-After","60");return false;
                }
                return true;
            }
        }).addPathPatterns("/partner","/partner/**","/api/partner/**","/api/admin/partner","/api/admin/partner/**");
    }
    // Short-lived counters in RAM only; do not trust client-supplied forwarding headers.
    private synchronized boolean accept(String address){
        long now=clock.millis();
        clients.entrySet().removeIf(e->e.getValue().start()+60000<=now);
        String key=kr.bampl.global.security.Hashes.sha256(salt + address);
        Window w=clients.get(key);
        if(w==null){if(clients.size()>=4096)return false;w=new Window(now,0);}
        if(w.count()>=30)return false;
        clients.put(key,new Window(w.start(),w.count()+1));return true;
    }
    @Scheduled(fixedDelay=60000,initialDelay=15000)
    void maintain(){
        admin.expire();
        var ids=db.queryForList("""
                SELECT id FROM partner_cases c WHERE NOT EXISTS
                (SELECT 1 FROM partner_files f WHERE f.case_id=c.id AND f.format='pdf')
                ORDER BY created_at LIMIT 20
                """,UUID.class);
        for(UUID id:ids){
            try{receipts.file(id,"pdf");}
            catch(RuntimeException e){LoggerFactory.getLogger(getClass()).warn("파트너 문서 생성 재시도 예정 ({})",e.getClass().getSimpleName());}
        }
    }
}
