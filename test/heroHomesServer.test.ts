import { describe, expect, it } from 'vitest';
import { hashPassword } from '../server/auth';
import { newPlayerState } from '../server/game';
import { startServer } from '../server/main';
import { canPlace } from '../src/game/economy';
import { snapshot } from '../src/game/layouts';
import type { MeResponse } from '../src/net/protocol';
import { SAVE_VERSION } from '../src/game/state';

describe('online hero home migration',()=>{
  it('migrates an existing account on login, saves one Hall and retains hero upgrades',async()=>{
    const srv=startServer({dbPath:':memory:',host:'127.0.0.1',port:0,secureCookies:false,requireInvite:false});
    await srv.ready;
    try {
      const now=Date.now(),s=newPlayerState('Legacy Hall Owner',now);s.version=5;
      s.buildings.find(b=>b.type==='dmc')!.level=5;
      for(const type of ['faculty','presidents'] as const){
        let placed=false;
        for(let y=2;y<35&&!placed;y++)for(let x=2;x<35;x++)if(canPlace(s,type,x,y)){
          s.buildings.push({id:s.nextId++,type,x,y,level:1});placed=true;break;
        }
        expect(placed).toBe(true);
      }
      s.layouts=[{name:'Legacy layout',pos:snapshot(s.buildings)},null,null];
      s.heroes.prof={level:3,hpFrac:.7,upgrade:{to:4,end:s.clock+3600,total:3600}};
      s.heroes.president={level:2,hpFrac:.5};
      srv.db.st.insertUser.run(s.playerName,await hashPassword('legacytestpass'),now,JSON.stringify(s),now);
      const base=`http://127.0.0.1:${srv.port}`;
      const login=await fetch(base+'/api/login',{method:'POST',headers:{'Content-Type':'application/json','X-CC':'1'},body:JSON.stringify({username:s.playerName,password:'legacytestpass'})});
      expect(login.status).toBe(200);
      const cookie=login.headers.get('set-cookie')!.split(';')[0];
      const response=await fetch(base+'/api/me',{headers:{Cookie:cookie,'X-CC':'1'}}),msg=await response.json() as MeResponse;
      expect(response.status).toBe(200);expect(msg.state.version).toBe(SAVE_VERSION);
      expect(msg.state.buildings.filter(b=>b.type==='faculty')).toHaveLength(1);
      expect(msg.state.buildings.find(b=>b.type==='faculty')!.level).toBe(2);
      expect(msg.state.buildings.some(b=>b.type==='presidents')).toBe(false);
      expect(msg.state.heroes.prof.level).toBe(3);expect(msg.state.heroes.prof.upgrade).toEqual(s.heroes.prof.upgrade);
      expect(msg.state.heroes.president.level).toBe(2);expect(msg.state.heroes.president.hpFrac).toBeGreaterThanOrEqual(.5);
      const stored=JSON.parse((srv.db.st.userByName.get(s.playerName) as {state:string}).state);
      expect(stored.version).toBe(SAVE_VERSION);expect(stored.buildings.some((b:{type:string})=>b.type==='presidents')).toBe(false);
    } finally {await srv.close();}
  });
});
