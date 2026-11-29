interface ProjectInfo {
  id: string;
  name: string;
  stoneHue: number;
}

type Project = ProjectInfo & ({ url: string } | { example: string } | { pending: true });

export const projects: Project[] = [
  {
    id: 'orbit',
    name: '轨道绘图机',
    stoneHue: 260,
    example: '从两个旋转的圆开始，改变半径和速度，看看一颗点经过的轨迹会长成什么样。封面是这类轨迹的视觉示意。',
  },
  {
    id: 'palette',
    name: '色彩拾取器',
    stoneHue: 15,
    example: '选择一张照片，从画面里提取一组代表色，再把喜欢的颜色复制到自己的设计里。',
  },
  {
    id: 'radio',
    name: '噪声电台',
    stoneHue: 164,
    example: '为不同的环境声分别调音量，试着把窗外的雨和房间里的风扇声配到一起。',
  },
  { id: 'slot-04', name: '项目 04', stoneHue: 38, pending: true },
  { id: 'slot-05', name: '项目 05', stoneHue: 191, pending: true },
  { id: 'slot-06', name: '项目 06', stoneHue: 322, pending: true },
  { id: 'slot-07', name: '项目 07', stoneHue: 107, pending: true },
  { id: 'slot-08', name: '项目 08', stoneHue: 221, pending: true },
  { id: 'slot-09', name: '项目 09', stoneHue: 47, pending: true },
];
