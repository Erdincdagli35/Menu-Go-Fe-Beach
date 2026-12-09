import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AdSenseComponent } from './adsense.component';

describe('AdSenseComponent', () => {
  let component: AdSenseComponent;
  let fixture: ComponentFixture<AdSenseComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AdSenseComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(AdSenseComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show a clearly labelled preview without loading a real ad', () => {
    component.previewMode = true;
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('TEST ÖNİZLEMESİ');
    expect(fixture.nativeElement.querySelector('ins.adsbygoogle')).toBeNull();
  });

  it('should not render a live ad without explicit consent', () => {
    component.enabled = true;
    component.publisherId = 'ca-pub-1234567890123456';
    component.slotId = '1234567890';
    component.consentGranted = false;
    fixture.detectChanges();

    expect(component.canRenderAd).toBeFalse();
    expect(fixture.nativeElement.querySelector('ins.adsbygoogle')).toBeNull();
  });

  it('should require valid AdSense identifiers', () => {
    component.enabled = true;
    component.consentGranted = true;
    component.publisherId = 'invalid';
    component.slotId = 'not-a-slot';

    expect(component.canRenderAd).toBeFalse();
  });
});
