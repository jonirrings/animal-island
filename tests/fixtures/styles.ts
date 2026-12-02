// 单独成模块，方便 fixture 用动态 import 控制「装不装样式」。
// 组件包本身不 import 这个文件（§4.1：组件包对样式零依赖）。
import '@animal-island/styles/animal.css';
