package ycscite;

import ycscite.io.*;
import ycscite.model.Network;
import ycscite.ui.GraphCanvas;
import java.awt.image.BufferedImage;
import java.nio.file.*;
import java.util.*;

/** Figure typography is a presentation change, not a new scientific analysis. */
public final class FigureStyleTests {
    private static Map<String,Object> copy(Map<String,Object> value){return MiniJson.obj(MiniJson.parse(MiniJson.write(value)));}
    private static int[] pixels(BufferedImage image){return image.getRGB(0,0,image.getWidth(),image.getHeight(),null,0,image.getWidth());}
    public static void run()throws Exception{
        var settings=new Settings(Map.of("annotation_font_size",16,"annotation_font_family","serif","legend_font_size",12,"legend_scale",1.5,"logo_scale",2.0,"logo_font_size",14,"logo_font_family","mono"));
        var style=FigureStyle.fromSettings(settings);
        TestAll.check("figure_style.settings_roundtrip",new Settings(copy(settings.map())).number("legend_scale")==1.5,"settings survive JSON round trips");
        for(var entry:Map.<String,Object>of("annotation_font_size",5,"legend_font_size",24.5,"legend_scale",0,"logo_scale",4,"logo_font_size",-1,"annotation_font_family","external-font","show_legend","true").entrySet()){
            boolean refused=false;try{new Settings(Map.of(entry.getKey(),entry.getValue()));}catch(IllegalArgumentException error){refused=true;}
            TestAll.check("figure_style.reject_"+entry.getKey(),refused,"invalid typography is rejected before rendering");
        }
        boolean finite=false;try{new Settings(Map.of("legend_scale",Double.NaN));}catch(IllegalArgumentException error){finite=true;}
        TestAll.check("figure_style.finite",finite,"non-finite scales are invalid");
        var graph=new Network("keyword");var a=graph.node("a","科学计量","keyword");var b=graph.node("b","知识图谱","keyword");a.weight=3;b.weight=2;a.cluster=1;b.cluster=1;a.addYear(2020);b.addYear(2024);graph.linkWeighted(a,b,2);graph.minYear=2020;graph.maxYear=2024;
        String fingerprint=ProjectStore.networkFingerprint(graph);var live=new GraphCanvas();live.setSize(920,620);live.show(graph,GraphCanvas.Mode.MERGED,"参数摘要");live.setFigureStyle(style);var state=live.captureState();var image=live.renderImage(920,620);
        var restored=new GraphCanvas();restored.setSize(920,620);restored.show(graph,GraphCanvas.Mode.MERGED,"ignored",state);var restoredImage=restored.renderImage(920,620);
        TestAll.check("figure_style.saved_pixels",Arrays.equals(pixels(image),pixels(restoredImage)),"font families, sizes and scales restore exactly");image.flush();restoredImage.flush();
        TestAll.check("figure_style.network_unchanged",fingerprint.equals(ProjectStore.networkFingerprint(graph)),"counts, links, clusters and metrics are unchanged");
        var old=copy(state);old.remove("figure_style");restored.restoreState(old);TestAll.check("figure_style.legacy_view",restored.getFigureStyle().number("annotation_font_size")==9,"old project views receive original defaults");
        String before=MiniJson.write(restored.captureState());var bad=copy(state);MiniJson.obj(bad.get("figure_style")).put("legend_scale",Double.POSITIVE_INFINITY);boolean rejected=false;try{restored.restoreState(bad);}catch(IllegalArgumentException error){rejected=true;}
        TestAll.check("figure_style.atomic_restore",rejected&&before.equals(MiniJson.write(restored.captureState())),"invalid style leaves live view unchanged");
        var alpha=new BufferedImage(1320,200,BufferedImage.TYPE_INT_ARGB);int[] source=new int[1320*200];for(int i=0;i<source.length;i++)source[i]=((i%256)<<24)|((i*17731)&0xffffff);alpha.setRGB(0,0,1320,200,source,0,1320);
        try(var variants=Branding.images(alpha,style)){
            TestAll.check("figure_style.footer_body_pixels",Arrays.equals(source,variants.plain().getRGB(0,0,1320,200,null,0,1320))&&Arrays.equals(source,variants.branded().getRGB(0,0,1320,200,null,0,1320)),"logo settings do not touch figure pixels or transparency");
            TestAll.check("figure_style.footer_scale",variants.plain().getHeight()==264&&variants.branded().getHeight()==264,"both logo variants share the enlarged footer");
        }alpha.flush();
        Path folder=Files.createTempDirectory("ycscite-figure-style-");Path svg=folder.resolve("network.svg");live.writeSvg(svg,1320,818);Branding.svgVariants(svg,true,1320,818,style);String vector=Files.readString(svg);
        TestAll.check("figure_style.svg_annotations",vector.contains("id=\"ycscite-annotations\"")&&vector.contains("font-family=\"serif\" font-size=\"16.0\"")&&vector.contains("id=\"ycscite-year-legend\"")&&vector.contains("font-family=\"monospace\""),"SVG annotations, legend and logo use saved typography");
        var hidden=copy(style.map());hidden.put("show_annotations",false);hidden.put("show_legend",false);live.setFigureStyle(FigureStyle.fromMap(hidden));live.writeSvg(svg,1320,818);vector=Files.readString(svg);
        TestAll.check("figure_style.hide_annotations",!vector.contains("ycscite-annotations")&&!vector.contains("ycscite-year-legend"),"clean exports can hide summary and legend independently of data");
        Path sourceReport=folder.resolve("source-report");var records=DemoData.generate(20);var reportSettings=new Settings(Map.of("image_scale",1,"charts",List.of("keywords"),"exports",List.of("png","svg","pdf","html","tsv")));NineFigureReport.write(records,sourceReport,message->{},reportSettings);
        byte[] originalPng=Files.readAllBytes(sourceReport.resolve("02-keywords.png")),originalNodes=Files.readAllBytes(sourceReport.resolve("data/keywords-nodes.tsv"));var originalManifest=MiniJson.obj(MiniJson.parse(Files.readString(sourceReport.resolve("manifest.json"))));
        var layout=MiniJson.obj(MiniJson.parse(Files.readString(sourceReport.resolve("layers/02-keywords/layout.json"))));TestAll.check("figure_style.editable_layers",MiniJson.arr(layout.get("layers")).size()==3&&Files.isRegularFile(sourceReport.resolve("layers/02-keywords/body.png")),"summary, legend, logo and scientific body are separate real renderer outputs");
        var patch=Map.<String,Object>of("annotation_offset_x",90.0,"annotation_offset_y",60.0,"legend_offset_x",130.0,"legend_offset_y",-110.0,"logo_offset_x",250.0,"logo_offset_y",-120.0,"graph_scale",1.8,"graph_offset_x",45.0,"graph_offset_y",-20.0,"show_legend",false);
        Path edited=folder.resolve("edited-report");var response=MiniJson.obj(NineFigureReport.restyle(Map.of("source",sourceReport.toString(),"output",edited.toString(),"chart","keywords","style",patch)));var editedManifest=MiniJson.obj(response.get("manifest"));
        TestAll.check("figure_style.render_only",Boolean.FALSE.equals(response.get("analysis_recomputed"))&&originalManifest.get("networks").equals(editedManifest.get("networks"))&&originalManifest.get("analysis_fingerprint").equals(editedManifest.get("analysis_fingerprint")),"layout-only updates preserve the frozen scientific analysis");
        TestAll.check("figure_style.history_immutable",Arrays.equals(originalPng,Files.readAllBytes(sourceReport.resolve("02-keywords.png")))&&Arrays.equals(originalNodes,Files.readAllBytes(edited.resolve("data/keywords-nodes.tsv"))),"source history and scientific tables are unchanged");
        TestAll.check("figure_style.position_changes_png",!Arrays.equals(originalPng,Files.readAllBytes(edited.resolve("02-keywords.png"))),"saved offsets and zoom alter actual exported pixels");
        TestAll.check("figure_style.position_parameters",new Settings(MiniJson.obj(editedManifest.get("parameters"))).number("graph_scale")==1.8&&new Settings(MiniJson.obj(editedManifest.get("parameters"))).number("logo_offset_y")==-120,"positions survive settings and report manifests");
        String movedSvg=Files.readString(edited.resolve("network.svg"));TestAll.check("figure_style.position_svg",movedSvg.contains("id=\"ycscite-annotations\" transform=\"translate(")&&!movedSvg.contains("ycscite-year-legend"),"vector exports move annotations and honor hidden legend");
        boolean scientificRefused=false;try{NineFigureReport.restyle(Map.of("source",sourceReport.toString(),"output",folder.resolve("invalid-analysis-change").toString(),"chart","keywords","style",Map.of("g_index_k",999)));}catch(IllegalArgumentException error){scientificRefused=true;}TestAll.check("figure_style.no_analysis_override",scientificRefused&&!Files.exists(folder.resolve("invalid-analysis-change")),"layout-only endpoint cannot silently change scientific options");
        Path sourceManifest=sourceReport.resolve("manifest.json");byte[] manifestBytes=Files.readAllBytes(sourceManifest);var forged=MiniJson.obj(MiniJson.parse(new String(manifestBytes,java.nio.charset.StandardCharsets.UTF_8)));MiniJson.obj(MiniJson.arr(forged.get("project_files")).getFirst()).put("file",sourceReport.resolve("projects/keywords.csl-proj").toAbsolutePath().toString());boolean absoluteRefused=false;
        try{Files.writeString(sourceManifest,MiniJson.write(forged));try{NineFigureReport.restyle(Map.of("source",sourceReport.toString(),"output",folder.resolve("absolute-path-output").toString(),"chart","keywords","style",Map.of()));}catch(IllegalArgumentException error){absoluteRefused=true;}}finally{Files.write(sourceManifest,manifestBytes);}
        TestAll.check("figure_style.reject_absolute_manifest_path",absoluteRefused&&!Files.exists(folder.resolve("absolute-path-output")),"untrusted absolute source paths cannot be re-targeted into original files");
        TestAll.check("figure_style.source_after_rejected_path",Arrays.equals(originalPng,Files.readAllBytes(sourceReport.resolve("02-keywords.png"))),"refused path edits leave original figures unchanged");
    }
}
