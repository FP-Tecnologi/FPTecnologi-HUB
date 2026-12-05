import { Module } from '@nestjs/common';
import { ChatService } from './chat.service.js';
import { ChatController, PublicChatController } from './chat.controller.js';
import { ChatCrmController } from './chat-crm.controller.js';
import { MailModule } from '../mail/mail.module.js';

@Module({
  imports: [MailModule],
  controllers: [ChatController, PublicChatController, ChatCrmController],
  providers: [ChatService],
  exports: [ChatService],
})
export class ChatModule {}
