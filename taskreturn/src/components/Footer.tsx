import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import Logo from './Logo';
export default function Footer() {
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const element=dialog.current;if(!element)return;const onClose=()=>{document.body.style.overflow='';};element.addEventListener('close',onClose);return()=>{element.removeEventListener('close',onClose);document.body.style.overflow='';};},[]);
  function openPrivacy(){dialog.current?.showModal();document.body.style.overflow='hidden';}
  return <>
    <footer className="footer"><div><Logo compact/><p>Human-computer interaction research</p></div><div className="footer-meta"><span>CS CURE Research Project</span><button onClick={openPrivacy}>Privacy information</button></div></footer>
    <dialog className="privacy-modal" ref={dialog} aria-labelledby="privacy-title" onClick={event => {
      if (event.target !== event.currentTarget) return;
      const rect = event.currentTarget.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.current?.close();
    }}>
      <button className="modal-close" autoFocus aria-label="Close privacy information" onClick={() => dialog.current?.close()}><X/></button>
      <h2 id="privacy-title">Privacy information</h2>
      <p>The homepage preview uses illustrative activity. The anonymous demo records temporary tab visibility and task activity only after you start.</p>
      <p>TaskReturn runs locally. Reset Demo clears temporary demo activity. Research Mode is a prototype for fictitious participant codes.</p>
      <button className="tr-button tr-secondary" onClick={() => dialog.current?.close()}>Close</button>
    </dialog>
  </>;
}
