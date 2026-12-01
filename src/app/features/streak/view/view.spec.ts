import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { View } from './view';

describe('View', () => {
  let component: View;
  let fixture: ComponentFixture<View>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [View],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(View);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
