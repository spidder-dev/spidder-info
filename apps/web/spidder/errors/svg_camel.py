from spidder import component, svg, line


@component
def Rule():
    return svg(line(x1=0, x2=100, y1=5, y2=5, strokeWidth=2), view_box="0 0 100 10")
