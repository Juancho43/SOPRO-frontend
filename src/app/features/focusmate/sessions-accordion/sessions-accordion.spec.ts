import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SessionsAccordion } from './sessions-accordion';

describe('SessionsAccordion', () => {
  let component: SessionsAccordion;
  let fixture: ComponentFixture<SessionsAccordion>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SessionsAccordion],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(SessionsAccordion);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
