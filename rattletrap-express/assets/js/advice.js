(function(R){
  'use strict';
  function cue(s,paused){
    if(s.done)return 'Stage clear  ★  '+R.points(s)+' points';
    if(paused)return 'Paused';
    if(s.stuck)return 'Tap Jump to spring off the honey ↗';
    if(s.stickyFlight)return 'Keep Roll held · Land on the ledge →';
    if(s.braced)return 'Tap Jump to kick off the wall ↖';
    if(s.kicking)return 'Hold Roll to run right on landing →';
    if(s.index===0){
      if(s.ground===3)return s.x<2970?'Lower path · Run right to the train':'Jump up onto the carriage!';
      if(!s.hits[0])return 'Hold ROLL to smash the wall →';
      if(s.x<1290)return 'Bonus jump at the winged ticket!';
      if(s.x<2050)return 'Keep rolling through the crate and drum!';
      if(s.x<2635)return 'Jump from the green strip for Teddy →';
      if(s.ground===2)return 'Jump now!';
      return 'Catch the red caboose!';
    }
    if(s.index===2){
      if(!s.hits[1]){
        if(s.dive)return 'Punch through the hay!';
        if(s.ground<0){
          if(s.rollHeld)return s.x<580?'Keep rolling to the hay':'Release Roll, then press it over hay';
          return s.x<680?'Wait for the hay…':'Roll now! Dive through the hay ↓';
        }
        if(s.x>=720 && s.x<=1080)return 'Release Roll · Jump, then tap Roll ↓';
        if(s.x>1080)return 'Go left to the hay and dive ←';
        if(s.x>=470)return 'Jump from green!';
        return 'Roll to green · Jump, then tap Roll ↓';
      }
      if(s.ground===2)return 'Roll off the roof for Peep →';
      const face=R.tracks[2].faces[0];
      if(s.kickUnlocked && s.ground===1 && s.x>=face.x-face.before && s.x<=face.x+face.after)return 'Jump for the roof shortcut ↖';
      if(s.x<1660)return 'Hold Roll through the crate →';
      return s.ground===1?'Jump now!':'Catch the train →';
    }
    if(s.index===3){
      if(s.ground===5){
        const cart=R.tracks[s.index].platforms[s.ground];
        return s.x<R.left(cart,s.time)+cart.lever?'Reach the lever →':'← Reach the lever';
      }
      if(s.ground===1)return 'Jump up under a drum to try again';
      if(s.ground===0)return s.x<435?'Roll · Jump from green to drum 1':'Jump now!';
      if(!s.hits.some(Boolean) && s.x<1036){
        if(s.dive)return 'Bounce high for Scout!';
        if(s.rollHeld)return s.x<645?'Keep rolling toward drum 1':'Release Roll to set up a dive';
        return s.x<766?'Wait for drum 1…':'Roll now! Dive for Scout ↓';
      }
      return s.hits[2]?'Reach the lever to free the cart →':'Hold Roll to climb the drums →';
    }
    if(s.index===4){
      if(s.ground===0)return 'Hold Roll to reach the striped wall →';
      if(s.ground<0 && (s.tickets&1) && !s.wing && !s.hits[1] && s.x>=980 && s.x<1280){
        if(s.dive)return 'Smash through the crate ↓';
        if(s.rollHeld)return 'Release Roll to set up a dive';
        return s.x<1150?'Wait for the crate…':'Roll now! Dive for the crate ↓';
      }
      if(R.tracks[4].platforms[s.ground]?.kind==='honeyroof')return s.x>=1880?'Jump now for Spike ↗':'Roll to the roof edge →';
      if(s.ground===3)return s.x>=1900?'Jump now!':'Roll to green for Spike →';
      if(s.honeyUnlocked && s.ground===2 && s.x<=1422)return s.x>=1328?'Jump for the honey shortcut ↗':'Optional honey shortcut ahead →';
      if(s.ground===2)return s.x>=1540?'Jump now!':'Roll to green · Jump to the wall →';
      if(s.ground===1||s.x<1160)return 'Roll down to the crate →';
      return s.x<1960?'Keep rolling to grab the wall →':'Land on the train →';
    }
    if(s.index===5){
      if(s.ground===0){
        if(s.x<400)return 'Hold Roll! First green goes high →';
        if(s.x<=525)return 'Jump now for Coal ↗';
        return s.x<775?'Low road · Jump at green →':'Jump now!';
      }
      if(s.ground===1)return 'Hold Roll off the shelf →';
      if(s.ground<0)return s.x>2700?'Land on the train →':'Keep rolling →';
      if((s.ground===2 && s.x>=1870) || (s.ground===3 && s.x>=2610))return 'Jump now!';
      return 'Outrun the wheel · Jump at green →';
    }
    if(s.index===6){
      if(s.ground===0)return s.x>=395?'Jump now! Aim for the left half':'Roll to green · Land on the left half';
      if(!s.hits[0] && s.x>=1000)return 'Jump onto the left half of skip 1 ←';
      if(s.ground===1)return s.x>=1050?'Jump now! Aim for the right half':'Roll to green · Land on the right half';
      if(!s.hits[1] && s.ground>=2)return 'Jump onto the right half of skip 2';
      if(s.hits[1])return s.x>2140?'Catch the train →':'Ramp up! Hold Roll to launch →';
      return s.hits[0]?'Land on the right half →':'Land on the left half →';
    }
    if(s.index===7){
      if(s.ground===0)return s.x>=455?'Jump now! Catch the bucket':'Hold Roll · Jump at green for the bucket';
      if(s.ground===1)return s.x>=1010?'Jump now! Keep Roll held to smash ↑':'Hold Roll · Jump at green to break out ↑';
      if(s.ground===2)return s.x>=1710?'Jump now!':'Roll to green for Sunny →';
      return s.hits[2] && s.x>1710?'Catch the train →':'Keep Roll held →';
    }
    if(s.index===8){
      if(s.ground===2)return s.x>=1715?'Jump now for Nectar!':'Roll to green for Nectar →';
      if(s.x>=1840)return 'Land on the train →';
      return s.ground<0?'Keep Roll held →':'Hold Roll to stick to the honey →';
    }
    if(s.index===9){
      if(s.draggingWax)return 'Sticky patch · Hold Roll to keep moving →';
      // A skim can leave only a few frames on the deck. Cue the player
      // during the last, bufferable part of a descending arc.
      const landing=s.ground<0 && s.vy>0 && ((s.hits[1] && s.x>=853 && s.x<990) ||
        (s.hits[2] && s.x>=1690 && s.x<1830));
      if(landing || (s.ground===0 && s.x>=905) || (s.ground===1 && s.x>=1710))return 'Jump now!';
      if(s.ground<0 && s.x>=1830)return 'Land on the train →';
      return s.ground<0?'Hold Roll through the skim →':'Hold Roll over the wax drums →';
    }
    if(s.index===10){
      const t=R.tracks[s.index], support=t.platforms[s.ground];
      if(s.ground===0)return s.x>=t.strips[0][0]?'Jump now! Aim for the first beetle':'Roll to green for the first beetle →';
      if(s.ground===t.checkpoint[2] || (s.hits[1] && s.ground<0 && s.vy>0 && s.x<1795))
        return s.x>=t.strips[1][0]?'Jump now! Aim for the last beetle':'Roll to green for the last beetle →';
      if(support?.kind==='beetle')return 'Hold Roll to bounce from the beetle →';
      return s.hits[2]?'Land on the hanging carriage →':'Hold Roll to bounce on the beetles →';
    }
    if(s.index===11){
      const t=R.tracks[s.index], support=t.platforms[s.ground];
      if(s.ground===0)return s.x>=t.strips[0][0]?'Jump now! Land on the hive':'Roll through the wax plugs →';
      if(support?.kind==='hivedrop'){
        if(s.hiveReleasedAt===null)return 'Roll through the last wax plug →';
        if(!s.hiveRidden)return 'Ride the hive down to green →';
        return s.x>=R.left(support,s.time)+support.strip[0]?'Jump now for Pollen!':'Roll to green for Pollen →';
      }
      return s.hiveReleasedAt===null?'Hold Roll · Land on the hive →':'Land on the train →';
    }
    if(s.index===12){
      const t=R.tracks[s.index], support=t.platforms[s.ground];
      // On a receding hook the green strip can pass under Pip before
      // touchdown. Signal in the jump buffer window on those late landings.
      if(s.ground<0 && s.vy>365 && t.platforms.some(p=>{
        if(p.kind!=='hook' || p.y<s.y || p.y-s.y>56)return false;
        const offset=s.x-R.left(p,s.time);
        return offset>=p.strip[0] && offset<=p.w;
      }))return 'Jump now! Leave the hook';
      // The high route can reach the green strip before landing on the deck.
      const deck=t.platforms[t.checkpoint[2]];
      if(s.ground<0 && s.vy>365 && s.y<=deck.y && deck.y-s.y<=56 &&
        s.x>=t.strips[1][0] && s.x<=deck.x+deck.w)return 'Jump now! Catch the hook';
      if(support?.kind==='hook'){
        const green=R.left(support,s.time)+support.strip[0];
        return s.x>=green?'Jump now! Leave the hook':'Hold Roll to green on the hook →';
      }
      if(s.ground>=0){
        const green=t.strips[s.ground===0?0:1][0];
        return s.x>=green?'Jump now! Catch the hook':'Roll to green for the next hook →';
      }
      return s.hits[2]?'Aim for the train below →':'Hold Roll to land on the hook →';
    }
    if(s.index===13){
      const t=R.tracks[s.index], edge=t.platforms[0].x+t.platforms[0].w;
      if(s.inverted)return 'Keep Roll held · Ride the ceiling →';
      if(s.windLift)return 'Keep Roll held · Ride the updraft ↑';
      if(s.x>=t.inversion.right)return 'Hold Roll · Drop onto the train →';
      if(s.ground>0)return 'Hold Roll into the updraft →';
      if(s.dive)return 'Stay tucked under the gust →';
      if(s.ground===0)return 'Roll off the lip · Get ready to dive →';
      if(s.rollHeld)return s.x<edge+18?'Roll off the lip →':'Release Roll to set up a dive';
      return !s.grace && s.x>=t.wind.left?'Roll now! Dive below the gust ↓':'Wait for the drop…';
    }
    if(s.index===14 || s.index===15){
      const t=R.tracks[s.index], support=t.platforms[s.ground];
      const strip=support && t.strips.find(([x,y])=>y===support.y && x>=support.x && x<support.x+support.w);
      if(strip && s.x>=strip[0])return 'Jump now!';
      if(s.index===14){
        if(strip || s.ground===t.checkpoint[2])return 'Hold Roll · Jump at green →';
        return s.hits[2]?'Land on the train →':'Stay curled through the drum bounces →';
      }
      if(s.ground===t.race.on && !s.pointsWon)return 'Roll to the switch →';
      if(s.pointsWon)return strip?'Points set · Jump at green →':'Points set · Land on the train →';
      if(strip)return s.ground===0?'Roll to race · Jump at green →':'Jump to the high track →';
      return s.x<t.strips[1][0]?'Land on the next deck →':'Land on the high track →';
    }
    if(s.index===16){
      const t=R.tracks[s.index];
      if(s.ground===0 || s.ground===1){
        const green=t.strips[s.ground][0];
        if(s.x>=green)return s.ground===0?'Jump now! Cross the snow gap':'Jump now! Board at the low bend';
        return s.ground===0?'Hold Roll · Follow the train’s shadow →':'Roll to green at the low bend →';
      }
      return s.x<t.strips[1][0]?'Land on the snowy track →':'Land on the train →';
    }
    if(s.index===17){
      const t=R.tracks[s.index], sled=t.sled;
      if(s.ground===0)return s.x>=t.strips[0][0]?'Jump now! Catch the loose roof':'Hold Roll · Jump at green to the roof';
      if(s.ground===sled.on){
        if(R.sledReady(s,t))return 'Jump now! Clear the fork →';
        if(s.sledSteer<.5)return 'Hold RIGHT to steer into the green chute →';
        return s.sledFork?'Ride to the green exit →':'Keep right · Follow the green chute →';
      }
      return s.sledFork?'Land on the train →':'Land on the loose roof →';
    }
    if(s.index===18){
      const t=R.tracks[s.index];
      if(!s.hits[0]){
        if(s.dive)return 'Punch through the false floor ↓';
        if(s.ground<0){
          if(s.rollHeld)return 'Release Roll to set up a dive';
          return s.x<700||s.grace?'Wait over the hatch…':'Roll now! Dive through the floor ↓';
        }
        if(s.x>1080)return 'Turn left to the hatch and dive ←';
        return s.x>=t.strips[0][0]?'Jump now! Dive through the false floor':'Roll to green · Jump toward the hatch';
      }
      if(s.ground===t.checkpoint[2])return s.x>=t.strips[1][0]?'Jump now! Catch the first vent':'Hold Roll · Jump to the first vent →';
      return s.hits[2]?'Land on the engine car →':'Hold Roll · Bounce on the vent platforms →';
    }
    if(s.index===19){
      const t=R.tracks[s.index], brakes=s.hits.filter(Boolean).length;
      if(s.ground===0)return s.x>=t.strips[0][0]?'Jump now! Land on brake 1':'Hold Roll · Jump at green to brake 1';
      if(s.ground===1 && brakes===1){
        return s.x<=1035 && s.vx<=-300?'Jump now! Keep LEFT to brake 2':'Brake 1/3 · Hold LEFT and Roll ←';
      }
      if(s.ground===2 && brakes===2){
        return s.x>=665 && s.vx>=300?'Jump now! Keep RIGHT to brake 3':'Brake 2/3 · Hold RIGHT and Roll →';
      }
      if(brakes===3)return 'All brakes down · Roll right to the station →';
      return 'Land on brake '+(brakes+1)+' ↓';
    }
    const mail=R.tracks[1].platforms[4];
    const distance=s.x-R.left(mail,s.time)-280;
    if(s.ground===4){
      if(!s.rolling && Math.abs(s.vx)<45)return distance>0?'Walk left to the mail sack ←':'Walk right to the mail sack →';
      if(!s.rolling)return 'Stop on the mail sack';
      return distance>=-115?'Release Roll · Stop on the sack':'Keep rolling to the mail sack →';
    }
    if(s.x>2560)return distance>=-115?'Release Roll · Stop on the sack':'Get ready to brake on the sack';
    if(s.ground===-1)return 'Land on the next car →';
    const p=R.tracks[1].platforms[s.ground];
    if(s.x>R.left(p,s.time)+p.w-170)return 'Jump now!';
    return 'Roll through crates · Jump the gaps →';
  }
  // Recovery and mandatory timing cues always take precedence over a bonus.
  R.signal=function(s,paused=false){
    const instruction=cue(s,paused),t=R.tracks[s.index];
    const offer=s.wing && s.x<t.tickets[1][0] && !s.done && !paused &&
      !/Release Roll|Roll now|Wait for/.test(instruction);
    const early=t.gold && !s.tickets && !paused && s.ground===0 && s.x<t.gold[1];
    const gold=early && s.x>=t.gold[0];
    const tip=s.index===0?'Tap Jump for the high tickets!':'Bonus · Tap Jump again!';
    if(early)return {text:gold?'Jump now for tickets!':'Roll · Jump at gold for tickets',
      action:gold?'jump':'',bonus:!!gold};
    if(offer && s.jumpHeld)return {text:'Let go of Jump · Tap again!',action:'',bonus:true};
    if(offer)return {text:tip,action:'jump',bonus:true};
    // Light only the immediate input. A preview of a later jump or a
    // held control should never tell the rider to take off again.
    let action='';
    if(/^(Jump now|Jump from green!|Tap Jump|Jump up onto)/.test(instruction))action='jump';
    else if(instruction.startsWith('Release Roll'))action='release';
    else if(instruction.startsWith('Roll now!'))action='roll';
    else if(instruction.startsWith('Brake 1/3'))action='left';
    else if(/^(Brake 2\/3|Hold RIGHT)/.test(instruction))action='right';
    return {text:instruction,action,bonus:false};
  };
})(window.RX);
