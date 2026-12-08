'use strict';
(() => {
  if (document.getElementById('chat-launch')) return;

  const launch = document.createElement('button');
  launch.id = 'chat-launch';
  launch.className = 'chat-launch chat-launch-icon';
  launch.type = 'button';
  launch.setAttribute('aria-expanded', 'false');
  launch.setAttribute('aria-controls', 'chat');
  launch.setAttribute('aria-label', 'Open chat');
  const mascot = document.createElement('img');
  mascot.src = 'assets/mascot/2.webp';
  mascot.alt = '';
  mascot.width = 52;
  mascot.height = 39;
  launch.append(mascot);
  const label = document.createElement('span');
  label.textContent = 'let’s chat';
  launch.append(label);

  const chat = document.createElement('div');
  chat.id = 'chat';
  chat.className = 'chat';
  chat.setAttribute('role', 'dialog');
  chat.setAttribute('aria-label', 'Let’s chat');
  chat.hidden = true;
  chat.innerHTML = `
    <div class="titlebar"><span>let’s chat!</span><button id="chat-close" type="button" aria-label="Close chat">×</button></div>
    <div class="chat-body">
      <div class="chat-intro"><img src="assets/mascot/3.webp" alt="" width="100" height="75"><p>Your next chapter starts with a conversation.</p></div>
      <div class="chat-buttons">
        <div class="say-hi-menu">
          <button class="say-hi-trigger" type="button" aria-expanded="false">Say Hi! <span aria-hidden="true">⌄</span></button>
          <div class="say-hi-options">
            <a href="https://wa.me/919136675234" target="_blank" rel="noopener">WhatsApp <span aria-hidden="true">↗</span></a>
            <a href="https://cal.com/potatoheadmedia/discoverycall" target="_blank" rel="noopener">Book a meet <span aria-hidden="true">↗</span></a>
          </div>
        </div>
      </div>
    </div>`;
  document.body.append(launch, chat);

  const setOpen = open => {
    chat.hidden = !open;
    launch.setAttribute('aria-expanded', String(open));
    launch.setAttribute('aria-label', open ? 'Close chat' : 'Open chat');
  };
  launch.addEventListener('click', () => setOpen(chat.hidden));
  chat.querySelector('#chat-close').addEventListener('click', () => setOpen(false));

  const sayHiMenu = chat.querySelector('.say-hi-menu');
  const sayHiTrigger = chat.querySelector('.say-hi-trigger');
  sayHiTrigger.addEventListener('click', () => {
    const open = !sayHiMenu.classList.contains('open');
    sayHiMenu.classList.toggle('open', open);
    sayHiTrigger.setAttribute('aria-expanded', String(open));
  });
  chat.querySelectorAll('.say-hi-options a').forEach(link => {
    link.addEventListener('click', () => setOpen(false));
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') setOpen(false);
  });
})();
