import { AfterViewChecked, AfterViewInit, Component, ElementRef, Input, OnChanges, SimpleChanges, ViewChild } from '@angular/core';

@Component({
  selector: 'app-adsense',
  templateUrl: './adsense.component.html',
  styleUrls: ['./adsense.component.css']
})
export class AdSenseComponent implements AfterViewInit, AfterViewChecked, OnChanges {
  @Input() enabled = false;
  @Input() previewMode = false;
  @Input() publisherId = '';
  @Input() slotId = '';
  @Input() consentGranted = false;

  @ViewChild('adSlot') adSlot?: ElementRef<HTMLElement>;

  private static scriptPromise: Promise<void> | null = null;
  private adInitialized = false;
  loadFailed = false;

  get canRenderAd(): boolean {
    return this.enabled && this.consentGranted &&
      /^ca-pub-\d+$/.test(this.publisherId) && /^\d+$/.test(this.slotId);
  }

  ngAfterViewInit(): void {
    this.renderAdWhenAllowed();
  }

  ngAfterViewChecked(): void {
    this.renderAdWhenAllowed();
  }

  ngOnChanges(_changes: SimpleChanges): void {
    this.renderAdWhenAllowed();
  }

  private renderAdWhenAllowed(): void {
    if (!this.canRenderAd || !this.adSlot || this.adInitialized) {
      return;
    }

    this.adInitialized = true;
    this.loadAdSenseScript()
      .then(() => {
        const adsWindow = window as Window & { adsbygoogle?: unknown[] };
        (adsWindow.adsbygoogle = adsWindow.adsbygoogle || []).push({});
      })
      .catch(() => {
        this.adInitialized = false;
        this.loadFailed = true;
      });
  }

  private loadAdSenseScript(): Promise<void> {
    if (AdSenseComponent.scriptPromise) {
      return AdSenseComponent.scriptPromise;
    }

    AdSenseComponent.scriptPromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.dataset['adsenseClient'] = this.publisherId;
      script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(this.publisherId);
      script.onload = () => resolve();
      script.onerror = () => {
        AdSenseComponent.scriptPromise = null;
        reject(new Error('AdSense script could not be loaded.'));
      };
      document.head.appendChild(script);
    });

    return AdSenseComponent.scriptPromise;
  }
}
