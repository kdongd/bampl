package kr.bampl.partner;

import java.awt.*;
import java.awt.font.FontRenderContext;
import java.awt.font.LineBreakMeasurer;
import java.awt.geom.AffineTransform;
import java.awt.image.BufferedImage;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.text.AttributedString;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.zip.*;
import javax.imageio.ImageIO;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

@Component
class PartnerRenderer {
    private static final int WIDTH=900, HEIGHT=1273, LEFT=58, BOTTOM=1180;
    private static final FontRenderContext METRICS=new FontRenderContext(new AffineTransform(),true,true);
    private static final ZoneId SEOUL=ZoneId.of("Asia/Seoul");
    private final Font font;
    private final BufferedImage logo;
    PartnerRenderer() throws IOException {
        var families=java.util.Set.of(GraphicsEnvironment.getLocalGraphicsEnvironment().getAvailableFontFamilyNames());
        font=List.of("NanumGothic", "Apple SD Gothic Neo", "Noto Sans CJK KR", Font.SANS_SERIF).stream()
                .filter(families::contains)
                .map(name->new Font(name,Font.PLAIN,20))
                .filter(candidate->candidate.canDisplayUpTo("한글밤플0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz@.:/-")==-1)
                .findFirst().orElseThrow(()->new IllegalStateException("한글과 영문을 지원하는 글꼴이 필요합니다."));
        try(var stream=new ClassPathResource("partner/public/logo.png").getInputStream()) {logo=ImageIO.read(stream);}
    }

    // Limit the working set of the renderer on the existing single-node deployment.
    synchronized Map<String,PartnerReceipts.Document> render(PartnerReceipts.Original original) {
        var e=original.evidence();
        List<String> paragraphs=new ArrayList<>(List.of("매장 정보 등록 및 콘텐츠 이용 동의서",
                "접수번호  "+e.id(), "운영자  "+e.policy().operator(), "매장  "+e.venue(),
                "매장 위치  "+(e.mapUrl().isEmpty()?e.address():e.mapUrl()), "서명자  "+e.signer(),
                "동의 완료  "+OffsetDateTime.parse(e.signedAt()).atZoneSameInstant(SEOUL)
                    .format(DateTimeFormatter.ofPattern("uuuu-MM-dd HH:mm:ss (VV)")),
                "전자서명 의사  "+e.policy().signature(), "동의서 버전  "+e.policy().version(),
                "원본 검증값 SHA-256  "+original.digest()));
        for(var c:e.policy().clauses()) {
            paragraphs.add(""); paragraphs.add("[동의함] "+c.title());
            paragraphs.addAll(c.text().lines().toList());
        }
        List<List<String>> pages=new ArrayList<>();
        List<String> lines=new ArrayList<>();
        var body=font.deriveFont(20f);
        for(String paragraph:paragraphs) {
            if(paragraph.isBlank()){lines.add("");continue;}
            var attr=new AttributedString(paragraph);
            attr.addAttribute(java.awt.font.TextAttribute.FONT,body);
            var measure=new LineBreakMeasurer(attr.getIterator(),METRICS);
            while(measure.getPosition()<paragraph.length()){
                int start=measure.getPosition();
                measure.nextLayout(WIDTH-2*LEFT);
                lines.add(paragraph.substring(start,measure.getPosition()));
            }
        }
        int perPage=(BOTTOM-142)/31;
        for(int i=0;i<lines.size();i+=perPage) pages.add(lines.subList(i,Math.min(lines.size(),i+perPage)));
        try {
            List<byte[]> jpegs=new ArrayList<>();
            var pngOut=new ByteArrayOutputStream();var jpgOut=new ByteArrayOutputStream();
            try(var pngZip=new ZipOutputStream(pngOut);var jpgZip=new ZipOutputStream(jpgOut)){
                for(int i=0;i<pages.size();i++){
                    var img=new BufferedImage(WIDTH,HEIGHT,BufferedImage.TYPE_INT_RGB);
                    var g=img.createGraphics();
                    g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING,RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
                    g.setRenderingHint(RenderingHints.KEY_FRACTIONALMETRICS,RenderingHints.VALUE_FRACTIONALMETRICS_ON);
                    g.setRenderingHint(RenderingHints.KEY_INTERPOLATION,RenderingHints.VALUE_INTERPOLATION_BICUBIC);
                    g.setColor(Color.WHITE);g.fillRect(0,0,WIDTH,HEIGHT);
                    g.setColor(Color.BLACK);g.fillRect(LEFT,34,154,64);
                    g.drawImage(logo,LEFT,34,LEFT+154,98,0,300,1024,724,null);
                    g.setFont(body);
                    int y=142;
                    for(String line:pages.get(i)){g.drawString(line,LEFT,y);y+=31;}
                    g.setFont(font.deriveFont(15f));
                    g.drawString("BAMPL   "+e.id()+"     "+(i+1)+" / "+pages.size(), LEFT, HEIGHT-45);
                    g.dispose();
                    String name=String.format("page-%03d",i+1);
                    pngZip.putNextEntry(new ZipEntry(name+".png")); ImageIO.write(img,"png",pngZip);pngZip.closeEntry();
                    var jpeg=new ByteArrayOutputStream();ImageIO.write(img,"jpg",jpeg);jpegs.add(jpeg.toByteArray());
                    jpgZip.putNextEntry(new ZipEntry(name+".jpg"));jpeg.writeTo(jpgZip);jpgZip.closeEntry();
                    img.flush();
                }
            }
            String base="bampl-"+e.id();
            return Map.of("pdf",new PartnerReceipts.Document(base+".pdf","application/pdf",pdf(jpegs)),
                    "png",new PartnerReceipts.Document(base+"-png.zip","application/zip",pngOut.toByteArray()),
                    "jpg",new PartnerReceipts.Document(base+"-jpg.zip","application/zip",jpgOut.toByteArray()));
        } catch(IOException e1){throw new UncheckedIOException(e1);}
    }

    // One JPEG XObject per A4 page. Images and PDF use the same server-rendered pages.
    private static byte[] pdf(List<byte[]> images) throws IOException {
        var out=new ByteArrayOutputStream();
        var offsets=new ArrayList<Integer>();
        ascii(out,"%PDF-1.4\n");
        object(out,offsets,"<< /Type /Catalog /Pages 2 0 R >>");
        var kids=new StringBuilder();
        for(int i=0;i<images.size();i++)kids.append(3+3*i).append(" 0 R ");
        object(out,offsets,"<< /Type /Pages /Count "+images.size()+" /Kids ["+kids+"] >>");
        for(byte[] jpeg:images){
            int page=offsets.size()+1;
            object(out,offsets,"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Image "+(page+2)+" 0 R >> >> /Contents "+(page+1)+" 0 R >>");
            byte[] cmd="q 595 0 0 842 0 0 cm /Image Do Q\n".getBytes(StandardCharsets.US_ASCII);
            stream(out,offsets,"",cmd);
            stream(out,offsets,"/Type /XObject /Subtype /Image /Width "+WIDTH+" /Height "+HEIGHT+" /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode",jpeg);
        }
        int start=out.size(), count=offsets.size()+1;
        ascii(out,"xref\n0 "+count+"\n0000000000 65535 f \n");
        for(int offset:offsets)ascii(out,String.format(java.util.Locale.ROOT,"%010d 00000 n \n",offset));
        ascii(out,"trailer\n<< /Size "+count+" /Root 1 0 R >>\nstartxref\n"+start+"\n%%EOF\n");
        return out.toByteArray();
    }
    private static void stream(ByteArrayOutputStream out,List<Integer> offsets,String attrs,byte[] bytes) throws IOException {
        begin(out,offsets);ascii(out,"<< "+attrs+" /Length "+bytes.length+" >>\nstream\n");out.write(bytes);
        ascii(out,"\nendstream\nendobj\n");
    }
    private static void object(ByteArrayOutputStream out,List<Integer> offsets,String value){
        begin(out,offsets);ascii(out,value+"\nendobj\n");
    }
    private static void begin(ByteArrayOutputStream out,List<Integer> offsets){
        offsets.add(out.size());ascii(out,offsets.size()+" 0 obj\n");
    }
    private static void ascii(ByteArrayOutputStream out,String s){out.writeBytes(s.getBytes(StandardCharsets.US_ASCII));}
}
