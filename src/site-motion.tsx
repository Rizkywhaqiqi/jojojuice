import {useEffect} from 'react';
import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import './motion.css';

/**
 * JOJO motion is a progressive enhancement. All content is readable without
 * JavaScript or when the user prefers reduced motion. Context + matchMedia
 * revert every inline transform/opacity and ScrollTrigger on unmount/change.
 *
 * Keep video playback in useCoordinatedVideo, not in this component.
 */
export default function SiteMotion(){
 useEffect(()=>{
  const root=document.querySelector<HTMLElement>('#main-content');
  if(!root)return;

  gsap.registerPlugin(ScrollTrigger);
  const media=gsap.matchMedia();
  const context=gsap.context(()=>{
   media.add({motion:'(prefers-reduced-motion: no-preference)',mobile:'(max-width: 760px)',desktop:'(min-width: 761px)'},({conditions})=>{
    if(!conditions?.motion)return;
    const isMobile=Boolean(conditions.mobile);
    const duration=isMobile?.58:.78;
    const distance=isMobile?16:28;

    // The counter hero handles its own camera pullback; avoid overlapping GSAP transforms.
    // The rest of the routes use a restrained title entrance.
    root.querySelectorAll<HTMLElement>(
     '.catalog-intro h1,.how-order-hero h1,.jojo-page-hero h1'
    ).forEach(title=>{
     gsap.fromTo(title,{autoAlpha:0,y:22},
      {autoAlpha:1,y:0,duration:.85,ease:'power3.out',
       delay:.1,clearProps:'opacity,visibility,transform'});
    });

    // Individual ScrollTriggers avoid layout shifts and never pin/scrub pages.
    const selector=[
     '.jojo-tropical-story .jojo-tropical-content',
     '.jojo-tropical-feature .jojo-tropical-feature-copy',
     '.jojo-picks-heading','.jojo-pick',
     '.jojo-gather-image','.jojo-gather-copy',
     '.jojo-community-top','.jojo-community-photos a',
     '.jojo-last-call',
     '.jojo-photo-story-heading','.jojo-editorial-gallery-photo',
     '.jojo-story-intro-heading','.jojo-story-intro-copy',
     '.jojo-story-values > div',
     '.refresher-magazine figure img',
     '.catalog-featured-text','.catalog-featured-images figure',
     '.catalog-body-head',
     '.jojo-directory-heading','.jojo-outlet-card',
     '.jojo-order-header','.jojo-service',
     '.jojo-contact-heading','.jojo-contact-grid > a',
     '.how-order-head','.how-order-step','.how-order-help > div'
    ].join(',');
    root.querySelectorAll<HTMLElement>(selector).forEach((node,index)=>{
     // Do not hide products, navigation or content on a small touch screen while scrolling.
     // Cards remain immediately usable; only light position shifts enhance the mobile reading rhythm.
     if(isMobile&&node.matches('.jojo-pick,.jojo-community-photos a'))return;
     const top=node.getBoundingClientRect().top;
     const settings={
      autoAlpha:1,
      y:0,
      duration,
      ease:'power2.out',
      delay:top<window.innerHeight*.86?Math.min(index%4,3)*.075:0,
      clearProps:'opacity,visibility,transform'
     };
     if(top<window.innerHeight*.86){
      gsap.fromTo(node,isMobile?{y:distance}:{autoAlpha:0,y:distance},settings);
     }else{
      gsap.fromTo(node,isMobile?{y:distance}:{autoAlpha:0,y:distance},{
       ...settings,
       scrollTrigger:{trigger:node,start:'top 92%',once:true}
      });
     }
    });

    // Full-width video sections softly fade in without moving or scaling
    // the playing <video>, protecting the approved 16:9 layout and loop.
    if(!isMobile)root.querySelectorAll<HTMLElement>('.jojo-full-bleed-film').forEach(film=>{
     gsap.fromTo(film,{opacity:.7},{opacity:1,duration:.95,ease:'power1.out',
      scrollTrigger:{trigger:film,start:'top 90%',once:true},
      clearProps:'opacity'});
    });
   });
  },root);

  return()=>{media.revert();context.revert()};
 },[]);
 return null;
}

