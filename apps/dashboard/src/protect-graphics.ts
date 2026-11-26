const graphicSelector = 'img, picture, svg, canvas, video, [role="img"], [data-protected-graphic]';

function preventGraphicContextMenu(event: MouseEvent) {
  const target = event.target;
  if (target instanceof Element && target.closest(graphicSelector)) {
    event.preventDefault();
  }
}

function preventGraphicDrag(event: DragEvent) {
  const target = event.target;
  if (target instanceof Element && target.closest(graphicSelector)) {
    event.preventDefault();
  }
}

document.addEventListener('contextmenu', preventGraphicContextMenu, true);
document.addEventListener('dragstart', preventGraphicDrag, true);
