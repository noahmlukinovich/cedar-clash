import { afterEach, describe, expect, it, vi } from 'vitest';
import { TouchInput, SETTLE_MS, PAIR_SETTLE_MS } from '../src/core/input';

function fixture() {
  vi.useFakeTimers();
  const listeners: Record<string, (e:any)=>void> = {};
  const globalListeners: Record<string, ()=>void> = {};
  vi.stubGlobal('document',{hidden:false,body:{classList:{toggle:vi.fn()}},addEventListener:(k:string,f:()=>void)=>{globalListeners[k]=f;}});
  vi.stubGlobal('window',{setTimeout,addEventListener:(k:string,f:()=>void)=>{globalListeners[k]=f;}});
  const canvas={addEventListener:(k:string,f:(e:any)=>void)=>{listeners[k]=f;},setPointerCapture:vi.fn()};
  const target={cam:{x:0,y:0,zoom:1,stopFling:vi.fn(),clampPos:vi.fn(),zoomAt:vi.fn()},
    onMouseDown:vi.fn(),onMouseMove:vi.fn(),onMouseUp:vi.fn(),onPointerCancel:vi.fn(),
    touchTroopAt:vi.fn(()=> 'freshman'),onTouchDeployDown:vi.fn(),onTouchDeployMove:vi.fn(),onTouchDeployUp:vi.fn()};
  let scene:any=target;
  const input=new TouchInput(canvas as any,()=>scene,(x)=>x>=0,()=>true,()=>{});
  const send=(type:string,id:number,x=100,y=100)=>listeners[type]({pointerType:'touch',pointerId:id,clientX:x,clientY:y,preventDefault:()=>{}});
  return {input,target,send,globalListeners,replace:()=>{scene={...target};}};
}
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();});
describe('independent troop touch routing',()=>{
  it('forwards four stationary fingers with distinct ids and the same troop',()=>{
    const {target,send}=fixture();for(let id=1;id<=4;id++)send('pointerdown',id,100+id,100);
    vi.advanceTimersByTime(SETTLE_MS);
    expect(target.onTouchDeployDown.mock.calls).toEqual([1,2,3,4].map(id=>[id,100+id,100,'freshman']));
    send('pointerup',2);send('pointermove',3,120,100);
    expect(target.onTouchDeployUp).toHaveBeenCalledWith(2);
    expect(target.onTouchDeployMove).toHaveBeenCalledWith(3,120,100);
    expect(target.onMouseDown).not.toHaveBeenCalled();
  });
  it('supports quick multi-finger taps before the settling delay',()=>{
    const {target,send}=fixture();send('pointerdown',1);send('pointerdown',2);send('pointerup',1);send('pointerup',2);
    vi.advanceTimersByTime(500);expect(target.onTouchDeployDown).toHaveBeenCalledTimes(2);
  });
  it('chooses pinch/pan when a pair moves before committing, without dropping troops',()=>{
    const {target,send}=fixture();send('pointerdown',1,100);send('pointerdown',2,200);send('pointermove',1,80);
    vi.advanceTimersByTime(500);expect(target.onTouchDeployDown).not.toHaveBeenCalled();expect(target.cam.x).not.toBe(0);
  });
  it('waits longer for a pair and recognizes a small early camera movement',()=>{
    const {target,send}=fixture();send('pointerdown',1,100);send('pointerdown',2,200);
    vi.advanceTimersByTime(SETTLE_MS+10);expect(target.onTouchDeployDown).not.toHaveBeenCalled();
    send('pointermove',1,104);vi.advanceTimersByTime(PAIR_SETTLE_MS);
    expect(target.onTouchDeployDown).not.toHaveBeenCalled();expect(target.cam.x).not.toBe(0);
  });
  it('cancels a finger before committing and releases remaining fingers on focus loss',()=>{
    const {target,send,globalListeners}=fixture();send('pointerdown',1);send('pointerdown',2);send('pointercancel',1);
    vi.advanceTimersByTime(PAIR_SETTLE_MS);expect(target.onTouchDeployDown.mock.calls.map(c=>c[0])).toEqual([2]);
    globalListeners.blur();expect(target.onTouchDeployUp).toHaveBeenCalledWith(2);
  });
  it('does not deliver delayed deployments into a replacement scene',()=>{
    const {target,send,replace}=fixture();send('pointerdown',1);replace();vi.advanceTimersByTime(SETTLE_MS);
    expect(target.onTouchDeployDown).not.toHaveBeenCalled();
  });
  it('does not route holds over the HUD as deployment positions',()=>{
    const {target,send}=fixture();send('pointerdown',1);vi.advanceTimersByTime(SETTLE_MS);send('pointermove',1,-1,100);
    expect(target.onTouchDeployMove).toHaveBeenCalledWith(1,-9999,-9999);
  });
  it('keeps the original mouse-style touch route for other cards and scenes',()=>{
    const {target,send}=fixture();target.touchTroopAt.mockReturnValue(null as any);send('pointerdown',1);send('pointerup',1);
    expect(target.onMouseDown).toHaveBeenCalledTimes(1);expect(target.onMouseUp).toHaveBeenCalledTimes(1);
    expect(target.onTouchDeployDown).not.toHaveBeenCalled();
  });
});
