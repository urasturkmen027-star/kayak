import React, { useEffect, useState } from 'react';
import { Modal, View } from 'react-native';
import { registerDialogHost, type DialogRequest } from '../lib/dialog';
import { useTheme } from '../state/AppContext';
import { Button, Row, T } from './ui';

/** Web için uygulama içi uyarı/onay penceresi */
export function DialogHost() {
  const { c } = useTheme();
  const [req, setReq] = useState<DialogRequest | null>(null);
  useEffect(() => {
    registerDialogHost(setReq);
    return () => registerDialogHost(null);
  }, []);
  if (!req) return null;
  const close = (ok: boolean) => {
    req.resolve(ok);
    setReq(null);
  };
  return (
    <Modal transparent visible animationType="fade" onRequestClose={() => close(false)}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <View style={{ backgroundColor: c.surface, borderRadius: 20, padding: 20, gap: 12, width: '100%', maxWidth: 420 }} accessibilityRole="alert">
          <T bold size={20}>{req.title}</T>
          {req.message ? <T>{req.message}</T> : null}
          <Row gap={8}>
            {req.cancel && <Button variant="secondary" title="Vazgeç" onPress={() => close(false)} style={{ flex: 1 }} />}
            <Button variant={req.destructive ? 'danger' : 'primary'} title={req.okText} onPress={() => close(true)} style={{ flex: 1 }} />
          </Row>
        </View>
      </View>
    </Modal>
  );
}
