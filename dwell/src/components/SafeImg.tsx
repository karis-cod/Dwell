import {useState} from 'react';
import Art from '../lib/Art';
// Shows the image; if the link is dead, shows the house illustration instead.
export default function SafeImg({src,alt,className=''}:{src?:string;alt:string;className?:string}){
const [bad,setBad]=useState(false);
return !src||bad?<Art className={className}/>:<img src={src} alt={alt} loading="lazy" onError={()=>setBad(true)} className={className}/>}
