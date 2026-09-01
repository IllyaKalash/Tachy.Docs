import Image from '@tiptap/extension-image';
import { ReactNodeViewRenderer } from '@tiptap/react';
import { ImageResizeComponent } from '../components/ImageResizeComponent';

export const CustomImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: element => element.getAttribute('width'),
        renderHTML: attributes => {
          if (!attributes.width) return {};
          return { width: attributes.width };
        }
      },
      rotation: {
        default: 0,
        parseHTML: element => {
          const val = element.getAttribute('data-rotation');
          return val ? parseFloat(val) || 0 : 0;
        },
        renderHTML: attributes => {
          if (!attributes.rotation) return {};
          return { 'data-rotation': attributes.rotation };
        }
      }
    };
  },
  addNodeView() {
    return ReactNodeViewRenderer(ImageResizeComponent);
  }
});
