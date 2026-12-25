// Offscreen Swing example. Layout and paint in the same Java2D user-space units.
import java.awt.*;
import java.awt.image.BufferedImage;
import java.nio.file.*;
import javax.imageio.ImageIO;
import javax.swing.*;

class Measure {
    static class Surface extends JPanel {
        final int radius;
        Surface(int radius, Color color) {
            super(new BorderLayout());
            this.radius = radius;
            setOpaque(false);
            setBackground(color);
        }
        protected void paintComponent(Graphics g) {
            g.setColor(getBackground());
            g.fillRoundRect(0, 0, getWidth(), getHeight(), radius * 2, radius * 2);
        }
    }
    static String observe(String key, JComponent view, JComponent root) {
        Rectangle b = SwingUtilities.convertRectangle(view.getParent(), view.getBounds(), root);
        String radius = view instanceof Surface s ? ",\"radius\":" + s.radius : "";
        if (key.equals("image")) radius += ",\"parent\":\"panel\",\"role\":\"art\"";
        if (key.equals("panel")) radius += ",\"role\":\"panel\"";
        return String.format("\"%s\":{\"x\":%d,\"y\":%d,\"width\":%d,\"height\":%d%s}",
                             key, b.x, b.y, b.width, b.height, radius);
    }
    public static void main(String[] args) throws Exception {
        String id = args[0];
        boolean drift = id.endsWith("drift");
        SwingUtilities.invokeAndWait(() -> {
            JPanel root = new JPanel(new BorderLayout());
            JPanel captions = new JPanel(new GridLayout(2, 1));
            JLabel title = new JLabel("Field recordings");
            JLabel note = new JLabel("Riverbank, morning");
            captions.add(title);
            captions.add(note);
            root.add(captions, BorderLayout.NORTH);
            Surface panel = new Surface(20, Color.BLUE);
            Surface image = new Surface(drift ? 4 : 12, Color.ORANGE);
            panel.setBorder(BorderFactory.createEmptyBorder(8, 8, 8, drift ? 14 : 8));
            panel.add(image);
            root.add(panel);
            root.setSize(220, 132);
            root.doLayout();
            captions.doLayout();
            panel.doLayout();
            BufferedImage bitmap = new BufferedImage(220, 132, BufferedImage.TYPE_INT_RGB);
            Graphics g = bitmap.createGraphics();
            root.printAll(g);
            g.dispose();
            String nodes = String.join(",", observe("panel", panel, root), observe("image", image, root),
                                       observe("title", title, root), observe("note", note, root));
            try {
                ImageIO.write(bitmap, "png", Path.of(id + ".png").toFile());
                Files.writeString(Path.of(id + ".json"), "{\"unit\":\"user\",\"nodes\":{" + nodes + "}}");
            } catch (Exception e) { throw new RuntimeException(e); }
        });
    }
}
