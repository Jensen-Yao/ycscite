package ycscite.io;

import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.nio.file.*;
import java.util.*;
import java.util.List;

/** Public local-report editing layers, rendered from the same chart code as exports. */
final class FigureLayers implements AutoCloseable {
    private final int width,height;
    private final FigureStyle style;
    private final Map<String,BufferedImage> images=new LinkedHashMap<>();
    FigureLayers(int width,int height,FigureStyle style){this.width=width;this.height=height;this.style=style;}
    Graphics2D graphics(String key){
        var image=images.computeIfAbsent(key,k->new BufferedImage(width,height,BufferedImage.TYPE_INT_ARGB));
        var g=image.createGraphics();g.setRenderingHint(RenderingHints.KEY_ANTIALIASING,RenderingHints.VALUE_ANTIALIAS_ON);g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING,RenderingHints.VALUE_TEXT_ANTIALIAS_ON);g.setRenderingHint(RenderingHints.KEY_STROKE_CONTROL,RenderingHints.VALUE_STROKE_PURE);return g;
    }
    private static Map<String,Object> layer(Path directory,String key,BufferedImage image)throws IOException{
        int left=image.getWidth(),top=image.getHeight(),right=-1,bottom=-1;
        int[] row=new int[image.getWidth()];for(int y=0;y<image.getHeight();y++){image.getRGB(0,y,row.length,1,row,0,row.length);for(int x=0;x<row.length;x++)if((row[x]>>>24)!=0){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);}}
        if(right<left)return Map.of("key",key,"empty",true);
        BufferedImage cropped=image.getSubimage(left,top,right-left+1,bottom-top+1);ImageIO.write(cropped,"png",directory.resolve(key+".png").toFile());
        return Map.of("key",key,"file",key+".png","x",left,"y",top,"width",cropped.getWidth(),"height",cropped.getHeight());
    }
    void write(Path figure,BufferedImage body)throws IOException{
        String name=figure.getFileName().toString().replaceFirst("\\.png$","");Path directory=Files.createDirectories(figure.getParent().resolve("layers").resolve(name));
        int fullHeight;try(var pair=Branding.images(body,style)){ImageIO.write(pair.plain(),"png",directory.resolve("body.png").toFile());fullHeight=pair.plain().getHeight();}
        var blank=new BufferedImage(width,height,BufferedImage.TYPE_INT_ARGB);var logoStyle=new LinkedHashMap<String,Object>(style.map());logoStyle.put("logo_offset_x",0.0);logoStyle.put("logo_offset_y",0.0);
        try(var logo=Branding.images(blank,FigureStyle.fromMap(logoStyle))){images.put("logo",logo.branded());var descriptors=new ArrayList<Map<String,Object>>();for(var entry:images.entrySet())descriptors.add(layer(directory,entry.getKey(),entry.getValue()));
            var manifest=new LinkedHashMap<String,Object>();manifest.put("schema_version",1);manifest.put("width",width);manifest.put("height",fullHeight);manifest.put("body_height",height);manifest.put("body_file","body.png");manifest.put("layers",descriptors);manifest.put("coordinates","original-figure-pixels");Files.writeString(directory.resolve("layout.json"),MiniJson.write(manifest));
            images.remove("logo");
        }finally{blank.flush();}
    }
    public void close(){for(var image:images.values())image.flush();images.clear();}
}
