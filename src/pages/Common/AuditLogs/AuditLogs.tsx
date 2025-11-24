import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Shield, Activity, UserCheck } from 'lucide-react';
import AuditLogsTab from './AuditLogsTab';
import SystemLogsTab from './SystemLogsTab';
import LoginLogsTab from './LoginLogsTab';

const AuditLogs: React.FC = () => {
  const [activeTab, setActiveTab] = useState('audit');

  return (
    <div className="w-full h-full flex flex-col">
      {/* Header Section */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Logs do Sistema</h1>
        <p className="text-gray-600">
          Visualize e monitore todas as atividades do sistema, incluindo auditoria, eventos do
          sistema e logs de autenticação.
        </p>
      </div>

      {/* Main Content - Ocupa todo o espaço restante */}
      <div className="flex-1 flex flex-col min-h-0">
        <Card className="flex-1 flex flex-col">
          <CardHeader className="flex-shrink-0">
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5" />
              Monitoramento de Atividades
            </CardTitle>
            <CardDescription>
              Acompanhe todas as ações e eventos do sistema em tempo real
            </CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col min-h-0 p-0">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full h-full flex flex-col">
              <div className="px-6 pt-0 pb-4 flex-shrink-0">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="audit" className="flex items-center gap-2">
                    <Shield className="w-4 h-4" />
                    Auditoria
                  </TabsTrigger>
                  <TabsTrigger value="system" className="flex items-center gap-2">
                    <Activity className="w-4 h-4" />
                    Sistema
                  </TabsTrigger>
                  <TabsTrigger value="login" className="flex items-center gap-2">
                    <UserCheck className="w-4 h-4" />
                    Login
                  </TabsTrigger>
                </TabsList>
              </div>

              <div className="flex-1 flex flex-col min-h-0 px-6 pb-6">
                <TabsContent value="audit" className="flex-1 flex flex-col min-h-0 mt-0">
                  <div className="flex-1 flex flex-col min-h-0">
                    <AuditLogsTab />
                  </div>
                </TabsContent>

                <TabsContent value="system" className="flex-1 flex flex-col min-h-0 mt-0">
                  <div className="flex-1 flex flex-col min-h-0">
                    <SystemLogsTab />
                  </div>
                </TabsContent>

                <TabsContent value="login" className="flex-1 flex flex-col min-h-0 mt-0">
                  <div className="flex-1 flex flex-col min-h-0">
                    <LoginLogsTab />
                  </div>
                </TabsContent>
              </div>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AuditLogs;
