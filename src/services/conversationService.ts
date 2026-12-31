import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { LIMITS } from '../lib/constants';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';
import { generateSafeId, sanitizeText } from '../lib/validators';
import { getTimestampMillis } from '../utils/dateFilters';
import { logActivity } from './activityService';
import type { Conversation, Message, MessageSender, Repository } from '../types';

const CONVS_COLLECTION = 'conversations';
const MESSAGES_COLLECTION = 'messages';

export async function createConversation(
  userId: string,
  repository: Repository,
  title: string
): Promise<Conversation> {
  const conversationId = generateSafeId('conv');
  const payload = {
    conversationId,
    userId,
    repositoryId: repository.repositoryId,
    repositoryName: sanitizeText(`${repository.owner}/${repository.name}`, 225),
    title: sanitizeText(title, LIMITS.TITLE_MAX),
    lastMessagePreview: '',
    messageCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, CONVS_COLLECTION, conversationId), payload);
    void logActivity({
      userId,
      action: 'conversation_created',
      entityType: 'conversation',
      entityId: conversationId,
      summary: `Started "${payload.title}"`,
    });
    const snap = await getDoc(doc(db, CONVS_COLLECTION, conversationId));
    return snap.data() as Conversation;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${CONVS_COLLECTION}/${conversationId}`);
  }
}

export async function listUserConversations(userId: string): Promise<Conversation[]> {
  try {
    const q = query(
      collection(db, CONVS_COLLECTION),
      where('userId', '==', userId),
      limit(LIMITS.DEFAULT_QUERY_LIMIT)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as Conversation)
      .sort((a, b) => getTimestampMillis(b.updatedAt) - getTimestampMillis(a.updatedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, CONVS_COLLECTION);
  }
}

export async function listAllConversations(): Promise<Conversation[]> {
  try {
    const q = query(collection(db, CONVS_COLLECTION), limit(LIMITS.DEFAULT_QUERY_LIMIT));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as Conversation)
      .sort((a, b) => getTimestampMillis(b.updatedAt) - getTimestampMillis(a.updatedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, CONVS_COLLECTION);
  }
}

export async function getConversationById(conversationId: string): Promise<Conversation | null> {
  try {
    const snap = await getDoc(doc(db, CONVS_COLLECTION, conversationId));
    return snap.exists() ? (snap.data() as Conversation) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${CONVS_COLLECTION}/${conversationId}`);
  }
}

export async function renameConversation(
  userId: string,
  conversationId: string,
  newTitle: string
): Promise<void> {
  try {
    await updateDoc(doc(db, CONVS_COLLECTION, conversationId), {
      title: sanitizeText(newTitle, LIMITS.TITLE_MAX),
      updatedAt: serverTimestamp(),
    });
    void logActivity({
      userId,
      action: 'conversation_renamed',
      entityType: 'conversation',
      entityId: conversationId,
      summary: `Renamed to "${sanitizeText(newTitle, 80)}"`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${CONVS_COLLECTION}/${conversationId}`);
  }
}

export async function deleteConversationCascade(userId: string, conversation: Conversation): Promise<void> {
  try {
    const batch = writeBatch(db);
    const msgsSnap = await getDocs(
      query(
        collection(db, MESSAGES_COLLECTION),
        where('userId', '==', userId),
        where('conversationId', '==', conversation.conversationId),
        limit(200)
      )
    );
    msgsSnap.docs.forEach((m) => batch.delete(m.ref));
    batch.delete(doc(db, CONVS_COLLECTION, conversation.conversationId));
    await batch.commit();

    void logActivity({
      userId,
      action: 'conversation_deleted',
      entityType: 'conversation',
      entityId: conversation.conversationId,
      summary: `Deleted "${sanitizeText(conversation.title, 80)}"`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${CONVS_COLLECTION}/${conversation.conversationId}`);
  }
}

export async function listConversationMessages(userId: string, conversationId: string): Promise<Message[]> {
  try {
    const q = query(
      collection(db, MESSAGES_COLLECTION),
      where('userId', '==', userId),
      where('conversationId', '==', conversationId),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as Message)
      .sort((a, b) => getTimestampMillis(a.createdAt) - getTimestampMillis(b.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, MESSAGES_COLLECTION);
  }
}

export async function addMessage(params: {
  userId: string;
  conversation: Conversation;
  content: string;
  sender: MessageSender;
  sourceReferences?: string[];
}): Promise<Message> {
  const messageId = generateSafeId('msg');
  const cleanContent = sanitizeText(params.content, LIMITS.MESSAGE_CONTENT_MAX);
  const refs = (params.sourceReferences || [])
    .map((r) => sanitizeText(r, 100))
    .filter(Boolean)
    .slice(0, LIMITS.SOURCE_REFS_MAX);

  const msgPayload = {
    messageId,
    conversationId: params.conversation.conversationId,
    userId: params.userId,
    sender: params.sender,
    content: cleanContent,
    sourceReferences: refs,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, MESSAGES_COLLECTION, messageId), msgPayload);
    batch.update(doc(db, CONVS_COLLECTION, params.conversation.conversationId), {
      lastMessagePreview: sanitizeText(cleanContent, LIMITS.MESSAGE_PREVIEW_MAX),
      messageCount: (params.conversation.messageCount || 0) + 1,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    const snap = await getDoc(doc(db, MESSAGES_COLLECTION, messageId));
    return snap.data() as Message;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, MESSAGES_COLLECTION);
  }
}

export async function updateMessage(params: {
  messageId: string;
  content: string;
  sender: MessageSender;
  sourceReferences?: string[];
}): Promise<void> {
  const refs = (params.sourceReferences || [])
    .map((r) => sanitizeText(r, 100))
    .filter(Boolean)
    .slice(0, LIMITS.SOURCE_REFS_MAX);

  try {
    await updateDoc(doc(db, MESSAGES_COLLECTION, params.messageId), {
      content: sanitizeText(params.content, LIMITS.MESSAGE_CONTENT_MAX),
      sender: params.sender,
      sourceReferences: refs,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${MESSAGES_COLLECTION}/${params.messageId}`);
  }
}

export async function deleteMessage(params: {
  conversation: Conversation;
  messageId: string;
}): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, MESSAGES_COLLECTION, params.messageId));
    batch.update(doc(db, CONVS_COLLECTION, params.conversation.conversationId), {
      messageCount: Math.max(0, (params.conversation.messageCount || 1) - 1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${MESSAGES_COLLECTION}/${params.messageId}`);
  }
}
