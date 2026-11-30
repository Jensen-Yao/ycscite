package ycscite.io;

import ycscite.Settings;
import java.awt.Font;
import java.util.*;

/** Independent, validated figure annotations; never changes the analyzed network. */
public final class FigureStyle {
    public static final Map<String,Object> DEFAULTS;
    private static final Set<String> FAMILIES=Set.of("auto","sans","serif","mono");
    private static final Map<String,double[]> RANGES=Map.of(
        "annotation_font_size",new double[]{6,28},"legend_font_size",new double[]{6,24},
        "legend_scale",new double[]{.5,2},"logo_scale",new double[]{.5,3},
        "logo_font_size",new double[]{0,28},"graph_scale",new double[]{.2,5});
    private static final Set<String> OFFSETS=Set.of("annotation_offset_x","annotation_offset_y","legend_offset_x","legend_offset_y","logo_offset_x","logo_offset_y","graph_offset_x","graph_offset_y");
    static {
        var defaults=new LinkedHashMap<String,Object>();
        defaults.put("annotation_font_size",9);defaults.put("annotation_font_family","auto");
        defaults.put("legend_font_size",8);defaults.put("legend_font_family","auto");
        defaults.put("legend_scale",1.0);defaults.put("logo_scale",1.0);
        defaults.put("logo_font_size",0);defaults.put("logo_font_family","auto");
        defaults.put("show_annotations",true);defaults.put("show_legend",true);
        defaults.put("graph_scale",1.0);for(String key:OFFSETS)defaults.put(key,0.0);
        DEFAULTS=Collections.unmodifiableMap(defaults);
    }
    private final Map<String,Object> values;
    private FigureStyle(Map<String,Object> values){this.values=Collections.unmodifiableMap(values);}
    public static FigureStyle defaults(){return fromMap(DEFAULTS);}
    public static FigureStyle fromSettings(Settings settings){
        var values=new LinkedHashMap<String,Object>();
        for(String key:DEFAULTS.keySet())values.put(key,settings.map().get(key));
        return fromMap(values);
    }
    /** Missing fields get old defaults, so pre-existing saved projects remain readable. */
    public static FigureStyle fromMap(Object value){
        if(value==null)return new FigureStyle(new LinkedHashMap<>(DEFAULTS));
        if(!(value instanceof Map<?,?> map))throw new IllegalArgumentException("figure_style must be an object");
        var values=new LinkedHashMap<String,Object>(DEFAULTS);
        for(var entry:map.entrySet()){
            if(!(entry.getKey() instanceof String key)||!DEFAULTS.containsKey(key))throw new IllegalArgumentException("Unknown figure style: "+entry.getKey());
            values.put(key,entry.getValue());
        }
        for(var entry:RANGES.entrySet()){
            Object raw=values.get(entry.getKey());
            if(!(raw instanceof Number number)||!Double.isFinite(number.doubleValue())||number.doubleValue()<entry.getValue()[0]||number.doubleValue()>entry.getValue()[1])throw new IllegalArgumentException(entry.getKey()+" must be finite in "+entry.getValue()[0]+".."+entry.getValue()[1]);
            if(entry.getKey().endsWith("font_size")&&number.doubleValue()!=Math.rint(number.doubleValue()))throw new IllegalArgumentException(entry.getKey()+" must be an integer");
        }
        for(String key:OFFSETS){Object raw=values.get(key);if(!(raw instanceof Number n)||!Double.isFinite(n.doubleValue())||Math.abs(n.doubleValue())>4000)throw new IllegalArgumentException(key+" must be finite in -4000..4000");}
        for(String key:List.of("annotation_font_family","legend_font_family","logo_font_family"))if(!(values.get(key) instanceof String family)||!FAMILIES.contains(family))throw new IllegalArgumentException(key+" must be auto, sans, serif or mono");
        for(String key:List.of("show_annotations","show_legend"))if(!(values.get(key) instanceof Boolean))throw new IllegalArgumentException(key+" must be boolean");
        return new FigureStyle(values);
    }
    public Map<String,Object> map(){return values;}
    public double number(String key){return ((Number)values.get(key)).doubleValue();}
    public boolean enabled(String key){return (Boolean)values.get(key);}
    public boolean defaultLegend(){return number("legend_font_size")==8&&number("legend_scale")==1&&values.get("legend_font_family").equals("auto");}
    public static Font logicalFont(String family,Font fallback,float size){
        String logical=switch(family){case "sans"->Font.SANS_SERIF;case "serif"->Font.SERIF;case "mono"->Font.MONOSPACED;default->null;};
        // Logical Java fonts use platform glyph fallback, including Chinese.
        return logical==null?fallback.deriveFont(size):new Font(logical,fallback.getStyle(),1).deriveFont(size);
    }
    public Font font(String key,Font fallback,float size){return logicalFont((String)values.get(key),fallback,size);}
    public String svgFamily(String key){return switch((String)values.get(key)){case "serif"->"serif";case "mono"->"monospace";default->"sans-serif";};}
}
