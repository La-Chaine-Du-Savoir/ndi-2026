import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from './components/navbar/navbar.component';
import { LoreWarningModalComponent } from './components/lore-warning-modal/lore-warning-modal.component';
import { PinguComponent } from './features/pingu/pingu.component';
import { FooterComponent } from './components/footer/footer.component';


@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent, LoreWarningModalComponent, PinguComponent, FooterComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  // ... gardez votre code existant ici s'il y en a
}