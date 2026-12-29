// Where the finished art lives. Everything drawn for the boards and the pages is
// a file under public/assets/wall, made by the scripts in tools/textures.
import { R } from '../assets';

export const A = (path) => R('assets/wall/' + path);
