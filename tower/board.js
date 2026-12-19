import * as T from 'three'
import {room} from './boardRoom.js'
import {film} from './boardFilm.js'

export function board({state,materials,units}){
  const scene=new T.Scene()
  const update=room(scene,materials,units)
  return {
    scene,
    bounds:[-4.13,4.12,-13.86,-.30],
    obstacles:[
      [-4.68,-1.51,-4.09,.30],[1.51,4.68,-4.09,.30],
      [-1.96,1.96,-11.57,-6.17],[-.71,.71,-12.69,-11.44],
      [-1.38,1.38,-6.22,-5.89],[3.64,4.71,-11.37,-6.49],
      [2.91,4.67,-13.69,-12.04]
    ],
    action:{name:'开会',point:[0,.762,-6.61],range:2.4},
    update,
    cinematic:film(scene,materials,state)
  }
}
